import { z } from 'zod'

export const createUserSchema = z.object({})
export type CreateUserDto = z.infer<typeof createUserSchema>

export const updateUserSchema = z.object({
  // fields validations
})
export type UpdateUserDto = z.infer<typeof updateUserSchema>
