import { Module } from "@nestjs/common";
import { EmailModule } from "../email/email.module";
import { AvatarStoreModule } from "../profile/avatar-store.module";
import { AdminAuthController } from "./admin-auth.controller";
import { AdminAuthService } from "./admin-auth.service";
import { AdminSessionGuard } from "./admin-session.guard";
import { AdminController } from "./admin.controller";
import { AdminUsersController } from "./users/admin-users.controller";
import { AdminUsersService } from "./users/admin-users.service";

/**
 * The internal admin. Deliberately does not import AuthModule: nothing here
 * should be able to reach a product session, and later admin sections import
 * the domain modules they read from, not the product's auth.
 */
@Module({
  // AvatarStoreModule has no product-auth dependency: it is storage only.
  imports: [EmailModule, AvatarStoreModule],
  controllers: [AdminAuthController, AdminController, AdminUsersController],
  providers: [AdminAuthService, AdminSessionGuard, AdminUsersService],
  exports: [AdminAuthService, AdminSessionGuard],
})
export class AdminModule {}
