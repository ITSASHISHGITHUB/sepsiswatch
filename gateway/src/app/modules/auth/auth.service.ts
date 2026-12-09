import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Role } from '../../../rbac/role.enum';
import { LoginDto } from './dto/login.dto';

interface DemoUser { username: string; passwordHash: string; role: Role }

/** DEMO ONLY: in-memory users. Plain passwords below are published in the README on purpose. */
const SEED: { username: string; password: string; role: Role }[] = [
  { username: 'clinician', password: 'clinician-demo', role: Role.Clinician },
  { username: 'admin', password: 'admin-demo', role: Role.Admin },
];

@Injectable()
export class AuthService {
  private readonly users: DemoUser[] = SEED.map((u) => ({
    username: u.username,
    role: u.role,
    passwordHash: bcrypt.hashSync(u.password, 10),
  }));

  constructor(private readonly jwt: JwtService) {}

  async login(dto: LoginDto) {
    const user = this.users.find((u) => u.username === dto.username);
    // Compare even for unknown users so response time does not reveal which usernames exist.
    const hash = user?.passwordHash ?? this.users[0].passwordHash;
    const ok = await bcrypt.compare(dto.password, hash);
    if (!user || !ok) throw new UnauthorizedException('Invalid credentials');
    const access_token = await this.jwt.signAsync({ sub: user.username, role: user.role });
    return { access_token, role: user.role };
  }
}
