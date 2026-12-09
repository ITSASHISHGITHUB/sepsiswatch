import { Role } from '../../rbac/role.enum';

export interface AuthUser {
  username: string;
  role: Role;
}
