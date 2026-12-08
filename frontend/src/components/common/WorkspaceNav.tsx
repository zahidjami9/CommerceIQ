import WorkspaceIcon from './WorkspaceIcon';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
export default function WorkspaceNav(){
 const {user}=useAuth(); const role=user?.role;
 const admin=role==='SUPER_ADMIN', owner=role==='BUSINESS_OWNER', manager=role==='STORE_MANAGER', staff=role==='INVENTORY_STAFF';
 const commercial=admin||owner||manager; const supplier=role==='SUPPLIER';
 const groups=[
 {title:admin?'PLATFORM':'WORKSPACE',items:[['Dashboard','/dashboard','dashboard',true],['My storefront & messages','/marketplace','box',supplier],['Stores & approvals','/stores','store',admin],['My stores','/stores','store',owner],['Users & access','/users','users',admin||owner],['Supplier approvals','/marketplace','box',admin]]},
 {title:'STORE OPERATIONS',items:[['Products','/products','box',commercial],['Inventory','/inventory','box',commercial||staff],['Orders','/orders','cart',commercial],['Customers','/customers','users',commercial],['Suppliers','/suppliers','truck',commercial],['Purchase orders','/purchase-orders','list',commercial],['Supplier marketplace','/marketplace','box',owner||manager]]},
 {title:'INTELLIGENCE & TOOLS',items:[['AI insights','/forecast','spark',commercial],['Business assistant','/intelligence','spark',commercial],['Business analytics & reports','/analytics','chart',commercial],['Notifications & tools','/tools','bell',true]]}
 ];
 return <nav className="side-nav cq-workspace-nav" aria-label="Workspace navigation">{groups.map(group=>{const visible=group.items.filter(item=>item[3]);return visible.length?<div className="cq-nav-group" key={group.title}><p>{group.title}</p>{visible.map(([label,path,icon])=><NavLink end key={String(path)} to={String(path)} className={({isActive})=>`nav-row ${isActive?'current':''}`}><span className="nav-icon" aria-hidden="true"><WorkspaceIcon name={String(icon)} size={18}/></span><span>{label}</span></NavLink>)}</div>:null})}</nav>;
}
