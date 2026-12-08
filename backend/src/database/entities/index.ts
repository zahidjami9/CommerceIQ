import { Organization } from './organization.entity';
import { TeamInvitation } from './team-invitation.entity';
import { Role } from './role.entity';
import { User } from './user.entity';
import { Store } from './store.entity';
import { StoreMember } from './store-member.entity';
import { Category } from './category.entity';
import { Product } from './product.entity';
import { Inventory } from './inventory.entity';
import { Customer } from './customer.entity';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { Supplier } from './supplier.entity';
import { PurchaseOrder } from './purchase-order.entity';
import { PurchaseOrderItem } from './purchase-order-item.entity';
import { StockMovement } from './stock-movement.entity';
import { Prediction } from './prediction.entity';
import { Notification } from './notification.entity';
import { AuditLog } from './audit-log.entity';

export const DATABASE_ENTITIES = [
  Organization,
  TeamInvitation,
  Role,
  User,
  Store,
  StoreMember,
  Category,
  Product,
  Inventory,
  Customer,
  Order,
  OrderItem,
  Supplier,
  PurchaseOrder,
  PurchaseOrderItem,
  StockMovement,
  Prediction,
  Notification,
  AuditLog,
];
