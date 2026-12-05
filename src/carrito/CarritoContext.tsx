import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiError } from '../api.ts'
import { useAuth } from '../auth/AuthContext.tsx'
import type { SetColeccionable } from '../data/sets.ts'
import { useToast } from '../toast/ToastContext.tsx'

// Carrito del usuario con sesión, guardado en el backend (/api/carrito).
//
// - La API identifica cada línea por su itemId; la UI trabaja por setId y aquí se traduce.
// - Los cambios se ven al instante (optimistas). Las peticiones van en una cola, una tras otra,
//   para que varios clics seguidos lleguen en orden y usen el itemId real.
// - Cuando la cola se vacía, la pantalla toma el carrito que devolvió el servidor.
//   Si el servidor rechaza algo (p. ej. sin stock), se avisa y se vuelve a pedir el carrito.

// --- Lo que responde la API ---
interface CartItemApi {
  itemId: number
  productId: number
  productName: string
  unitPrice: number
  quantity: number
  subtotal: number
}

interface CartApi {
  id: number | null
  items: CartItemApi[]
  totalItems: number
  total: number
}

export interface ItemCarrito {
  setId: number
  cantidad: number
  // Datos del servidor: permiten mostrar la línea aunque el set ya no esté en el catálogo
  nombre: string
  precio: number
}

// Línea tal como la tiene el servidor (con su itemId)
interface ItemServidor extends ItemCarrito {
  itemId: number
}

interface CarritoValue {
  items: ItemCarrito[]
  // Total de unidades (lo que muestra el globito del ícono)
  unidades: number
  // Primera carga del carrito desde el servidor
  cargando: boolean
  // El ADMIN no tiene carrito en el backend (la API le responde 403)
  disponible: boolean
  // Devuelve cuántas unidades se agregaron de verdad (puede ser menos por el stock, o 0 si falló)
  agregar: (set: SetColeccionable, cantidad?: number) => Promise<number>
  cambiarCantidad: (setId: number, cantidad: number) => Promise<void>
  quitar: (setId: number) => Promise<void>
  vaciar: () => Promise<void>
  // Vuelve a agregar una lista de items (para "Deshacer")
  restaurar: (items: Pick<ItemCarrito, 'setId' | 'cantidad'>[]) => Promise<void>
  recargar: () => Promise<void>
  // No se pudo traer el carrito del servidor (se limpia al lograrlo)
  error: string | null
  // Espera a que lleguen los cambios en camino. false = alguno falló y el carrito ya no es el que se veía
  esperarPendientes: () => Promise<boolean>
  // Panel lateral
  abierto: boolean
  abrir: () => void
  cerrar: () => void
}

const CarritoContext = createContext<CarritoValue | null>(null)

const RUTA = '/api/carrito'

function aItems(cart: CartApi): ItemServidor[] {
  return cart.items.map((i) => ({
    itemId: i.itemId,
    setId: i.productId,
    cantidad: i.quantity,
    nombre: i.productName,
    precio: Number(i.unitPrice),
  }))
}

function mensajeDeError(e: unknown) {
  return e instanceof ApiError ? e.message : 'No se pudo actualizar el carrito.'
}

export function CarritoProvider({ children }: { children: ReactNode }) {
  const { user, authFetch } = useAuth()
  const toast = useToast()
  const username = user?.username ?? null
  const disponible = !!user && user.role !== 'ADMIN'

  const [items, setItems] = useState<ItemCarrito[]>([])
  const [cargando, setCargando] = useState(disponible)
  const [abierto, setAbierto] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Al cambiar de sesión (login/logout) se empieza de cero con el carrito de ese usuario
  const [dueno, setDueno] = useState(username)
  if (dueno !== username) {
    setDueno(username)
    setItems([])
    setCargando(disponible)
    setAbierto(false)
    setError(null)
  }

  // Lo que se ve en pantalla (incluye cambios optimistas todavía no confirmados)
  const itemsRef = useRef<ItemCarrito[]>([])
  // Lo último que respondió el servidor: de aquí salen los itemId
  const servidorRef = useRef<ItemServidor[]>([])
  // Peticiones en cola y la cola misma
  const pendientesRef = useRef(0)
  const colaRef = useRef<Promise<unknown>>(Promise.resolve())
  // Cuántas peticiones han fallado (lo usa esperarPendientes)
  const fallosRef = useRef(0)
  // Cada sesión tiene su número; lo que llegue de una sesión anterior se ignora
  const sesionRef = useRef(0)

  // authFetch cambia en cada render del AuthProvider: se usa la versión más reciente
  const fetchRef = useRef(authFetch)
  useEffect(() => {
    fetchRef.current = authFetch
  }, [authFetch])

  const mostrar = useCallback((lista: ItemCarrito[]) => {
    itemsRef.current = lista
    setItems(lista)
  }, [])

  // Al cambiar de sesión se pide el carrito de ese usuario al servidor
  useEffect(() => {
    const sesion = ++sesionRef.current
    pendientesRef.current = 0
    colaRef.current = Promise.resolve()
    servidorRef.current = []
    itemsRef.current = []
    if (!username || !disponible) return
    fetchRef.current<CartApi>(RUTA)
      .then((cart) => {
        if (sesion !== sesionRef.current || pendientesRef.current > 0) return
        servidorRef.current = aItems(cart)
        mostrar(servidorRef.current)
      })
      .catch((e) => {
        if (sesion !== sesionRef.current) return
        setError(mensajeDeError(e))
        toast.error(mensajeDeError(e))
      })
      .finally(() => {
        if (sesion === sesionRef.current) setCargando(false)
      })
  }, [username, disponible, mostrar, toast])

  // Mete una petición a la cola. `peticion` se ejecuta cuando le toca, así lee los itemId al día.
  // Puede devolver null si al final no había nada que hacer.
  const encolar = useCallback(
    (peticion: () => Promise<CartApi | null>): Promise<void> => {
      const sesion = sesionRef.current
      pendientesRef.current++

      const tarea = colaRef.current.then(async () => {
        if (sesion !== sesionRef.current) return
        let error: unknown = null
        try {
          const cart = await peticion()
          if (cart && sesion === sesionRef.current) {
            servidorRef.current = aItems(cart)
            setError(null)
          }
        } catch (e) {
          error = e
          fallosRef.current++
        }
        if (sesion !== sesionRef.current) return

        if (error) {
          toast.error(mensajeDeError(error))
          try {
            const cart = await fetchRef.current<CartApi>(RUTA)
            if (sesion === sesionRef.current) servidorRef.current = aItems(cart)
          } catch {
            // Sin conexión: se queda con lo último que se supo del servidor
          }
          if (sesion !== sesionRef.current) return
        }

        pendientesRef.current--
        // Ya no hay nada en camino: la pantalla muestra lo que tiene el servidor
        if (pendientesRef.current === 0 && sesion === sesionRef.current) mostrar(servidorRef.current)
        if (error) throw error
      })

      colaRef.current = tarea.catch(() => {})
      return tarea
    },
    [mostrar, toast],
  )

  // itemId de un set según el servidor (se lee justo cuando la petición sale de la cola)
  const idDe = useCallback((setId: number) => servidorRef.current.find((i) => i.setId === setId)?.itemId, [])

  const recargar = useCallback(
    () => encolar(() => fetchRef.current<CartApi>(RUTA)).catch(() => {}),
    [encolar],
  )

  const esperarPendientes = useCallback(async () => {
    const antes = fallosRef.current
    // Mientras se espera pueden entrar más cambios a la cola
    while (pendientesRef.current > 0) await colaRef.current
    return fallosRef.current === antes
  }, [])

  const agregar = useCallback(
    async (set: SetColeccionable, cantidad = 1) => {
      if (!disponible) return 0
      const actual = itemsRef.current.find((i) => i.setId === set.id)?.cantidad ?? 0
      // Nunca más unidades de las que hay en stock (el servidor también lo valida)
      const agregadas = Math.max(0, Math.min(cantidad, set.stock - actual))
      if (agregadas === 0) return 0

      mostrar(
        actual > 0
          ? itemsRef.current.map((i) => (i.setId === set.id ? { ...i, cantidad: i.cantidad + agregadas } : i))
          : [...itemsRef.current, { setId: set.id, cantidad: agregadas, nombre: set.nombre, precio: set.precio }],
      )
      try {
        await encolar(() =>
          fetchRef.current<CartApi>(`${RUTA}/items`, {
            method: 'POST',
            body: { productId: set.id, quantity: agregadas },
          }),
        )
        return agregadas
      } catch {
        return 0
      }
    },
    [disponible, encolar, mostrar],
  )

  const quitar = useCallback(
    async (setId: number) => {
      if (!itemsRef.current.some((i) => i.setId === setId)) return
      mostrar(itemsRef.current.filter((i) => i.setId !== setId))
      await encolar(async () => {
        const itemId = idDe(setId)
        return itemId === undefined
          ? null
          : fetchRef.current<CartApi>(`${RUTA}/items/${itemId}`, { method: 'DELETE' })
      }).catch(() => {})
    },
    [encolar, idDe, mostrar],
  )

  const cambiarCantidad = useCallback(
    async (setId: number, cantidad: number) => {
      if (cantidad <= 0) return quitar(setId)
      const item = itemsRef.current.find((i) => i.setId === setId)
      if (!item || item.cantidad === cantidad) return
      mostrar(itemsRef.current.map((i) => (i.setId === setId ? { ...i, cantidad } : i)))
      await encolar(async () => {
        const itemId = idDe(setId)
        return itemId === undefined
          ? null
          : fetchRef.current<CartApi>(`${RUTA}/items/${itemId}`, { method: 'PUT', body: { quantity: cantidad } })
      }).catch(() => {})
    },
    [encolar, idDe, mostrar, quitar],
  )

  // La API no tiene un "vaciar": se borra línea por línea
  const vaciar = useCallback(async () => {
    if (itemsRef.current.length === 0) return
    mostrar([])
    await encolar(async () => {
      let ultimo: CartApi | null = null
      for (const { itemId } of servidorRef.current) {
        ultimo = await fetchRef.current<CartApi>(`${RUTA}/items/${itemId}`, { method: 'DELETE' })
      }
      return ultimo
    }).catch(() => {})
  }, [encolar, mostrar])

  // Vuelve a agregar cada set con su cantidad (el POST suma a lo que ya haya)
  const restaurar = useCallback(
    async (lista: Pick<ItemCarrito, 'setId' | 'cantidad'>[]) => {
      if (!disponible || lista.length === 0) return
      await encolar(async () => {
        let ultimo: CartApi | null = null
        for (const { setId, cantidad } of lista) {
          ultimo = await fetchRef.current<CartApi>(`${RUTA}/items`, {
            method: 'POST',
            body: { productId: setId, quantity: cantidad },
          })
        }
        return ultimo
      }).catch(() => {})
    },
    [disponible, encolar],
  )

  const abrir = useCallback(() => setAbierto(true), [])
  const cerrar = useCallback(() => setAbierto(false), [])

  const value = useMemo<CarritoValue>(
    () => ({
      items,
      unidades: items.reduce((suma, i) => suma + i.cantidad, 0),
      cargando,
      disponible,
      agregar,
      cambiarCantidad,
      quitar,
      vaciar,
      restaurar,
      recargar,
      error,
      esperarPendientes,
      abierto,
      abrir,
      cerrar,
    }),
    [items, cargando, disponible, agregar, cambiarCantidad, quitar, vaciar, restaurar, recargar, error, esperarPendientes, abierto, abrir, cerrar],
  )

  return <CarritoContext.Provider value={value}>{children}</CarritoContext.Provider>
}

export function useCarrito() {
  const value = useContext(CarritoContext)
  if (!value) throw new Error('useCarrito debe usarse dentro de <CarritoProvider>')
  return value
}
