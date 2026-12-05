import type { SetApi } from '../data/mapSet.ts'

// Sets del vendedor con sesión: /api/vendedor/sets
export const RUTA_SETS_VENDEDOR = '/api/vendedor/sets'

// Cuerpo de POST y PUT (ProductRequest en el backend)
export interface SetRequest {
  name: string
  description: string
  price: number
  pieceCount: number
  imageUrl: string
  category: string
  stock: number
}

// Lo que se escribe en el formulario (todo texto)
export type SetForm = Record<keyof SetRequest, string>
export type ErroresSet = Partial<Record<keyof SetRequest, string>>

export const FORM_VACIO: SetForm = {
  name: '',
  description: '',
  price: '',
  pieceCount: '',
  imageUrl: '',
  category: '',
  stock: '',
}

export const aForm = (s: SetApi): SetForm => ({
  name: s.name,
  description: s.description,
  price: String(s.price),
  pieceCount: String(s.pieceCount),
  imageUrl: s.imageUrl,
  category: s.category,
  stock: String(s.stock),
})

// El backend usa Integer de Java
const MAX_ENTERO = 2147483647

export const esEntero = (texto: string, minimo: number) =>
  /^\d+$/.test(texto.trim()) && Number(texto) >= minimo && Number(texto) <= MAX_ENTERO

// Mismas reglas y mensajes que ProductRequest
export function validarSet(f: SetForm): ErroresSet {
  const errores: ErroresSet = {}

  if (!f.name.trim()) errores.name = 'El nombre es obligatorio'
  else if (f.name.length > 255) errores.name = 'El nombre no puede superar 255 caracteres'

  if (!f.description.trim()) errores.description = 'La descripción es obligatoria'
  else if (f.description.length > 2000) errores.description = 'La descripción no puede superar 2000 caracteres'

  const precio = f.price.trim()
  if (!precio) errores.price = 'El precio es obligatorio'
  else if (!/^\d{1,8}(\.\d{1,2})?$/.test(precio)) errores.price = 'El precio admite máximo 2 decimales'
  else if (Number(precio) < 0.01) errores.price = 'El precio debe ser mayor a 0'

  if (!f.pieceCount.trim()) errores.pieceCount = 'El número de piezas es obligatorio'
  else if (!esEntero(f.pieceCount, 1)) errores.pieceCount = 'El set debe tener al menos 1 pieza'

  if (!f.imageUrl.trim()) errores.imageUrl = 'La imagen es obligatoria'
  // No lo valida ProductRequest, pero la columna de la base de datos es de 255
  else if (f.imageUrl.trim().length > 255) errores.imageUrl = 'La dirección de la imagen no puede superar 255 caracteres'

  if (!f.category) errores.category = 'Selecciona una categoría'

  if (!f.stock.trim()) errores.stock = 'El stock es obligatorio'
  else if (!esEntero(f.stock, 0)) errores.stock = 'El stock no puede ser negativo'

  return errores
}

export const aRequest = (f: SetForm): SetRequest => ({
  name: f.name.trim(),
  description: f.description.trim(),
  price: Number(f.price),
  pieceCount: Number(f.pieceCount),
  imageUrl: f.imageUrl.trim(),
  category: f.category,
  stock: Number(f.stock),
})
