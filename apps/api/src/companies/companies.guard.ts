import { CanActivate, Injectable, NotFoundException } from '@nestjs/common';
import { companiesEnabled } from './companies.service';

/** While companies are off, their routes do not exist. */
@Injectable()
export class CompaniesGuard implements CanActivate {
  canActivate(): boolean {
    if (!companiesEnabled()) throw new NotFoundException();
    return true;
  }
}
