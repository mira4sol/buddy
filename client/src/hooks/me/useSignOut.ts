import { useMutation } from '@tanstack/react-query'
import { leaveToLogin } from '#/lib/queryClient'
import { signOut } from '#/services/auth.service'

export const useSignOut = () => useMutation({ mutationFn: signOut, onSuccess: leaveToLogin })
