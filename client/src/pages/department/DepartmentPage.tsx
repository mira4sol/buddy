import { useIsDesktop } from '#/hooks/useIsDesktop'
import { DepartmentDesktop } from './DepartmentDesktop'
import { DepartmentMobile } from './DepartmentMobile'

export const DepartmentPage = () => (useIsDesktop() ? <DepartmentDesktop /> : <DepartmentMobile />)
