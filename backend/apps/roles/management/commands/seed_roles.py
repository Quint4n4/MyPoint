from django.core.management.base import BaseCommand

from apps.roles.models import Permission, Role, RolePermission

ROLES = [
    ('super_admin', 'Super Administrador', 'Administrador de la plataforma SaaS', 1),
    ('super_admin_support', 'Super Admin Soporte', 'Soporte técnico con acceso limitado', 2),
    ('owner', 'Dueño de Empresa', 'Propietario del negocio, acceso total', 3),
    ('general_manager', 'Gerente General', 'Gerente general del negocio', 4),
    ('branch_manager', 'Gerente de Sucursal', 'Gerente de una sucursal específica', 5),
    ('supervisor', 'Supervisor', 'Supervisor de turno', 6),
    ('cashier', 'Cajero', 'Operador de punto de venta', 7),
    ('staff', 'Personal', 'Personal general (inventario, reposición)', 8),
]

PERMISSIONS = [
    # Users
    ('users:create', 'users', 'Crear usuarios', 'medium'),
    ('users:read', 'users', 'Ver usuarios', 'low'),
    ('users:update', 'users', 'Editar usuarios', 'medium'),
    ('users:delete', 'users', 'Eliminar usuarios', 'high'),
    ('users:assign_roles', 'users', 'Asignar roles', 'high'),

    # Branches
    ('branches:create', 'branches', 'Crear sucursales', 'medium'),
    ('branches:read', 'branches', 'Ver sucursales', 'low'),
    ('branches:update', 'branches', 'Editar sucursales', 'medium'),
    ('branches:delete', 'branches', 'Eliminar sucursales', 'high'),

    # Products
    ('products:create', 'products', 'Crear productos', 'low'),
    ('products:read', 'products', 'Ver productos', 'low'),
    ('products:update', 'products', 'Editar productos', 'low'),
    ('products:delete', 'products', 'Eliminar productos', 'medium'),
    ('products:import', 'products', 'Importar productos', 'medium'),

    # Inventory
    ('inventory:read', 'inventory', 'Ver inventario', 'low'),
    ('inventory:adjust', 'inventory', 'Ajustar inventario', 'medium'),
    ('inventory:transfer', 'inventory', 'Transferir inventario', 'medium'),

    # Sales / POS
    ('sales:create', 'sales', 'Crear ventas', 'low'),
    ('sales:read', 'sales', 'Ver ventas', 'low'),
    ('sales:cancel', 'sales', 'Cancelar ventas', 'high'),
    ('sales:refund', 'sales', 'Reembolsar ventas', 'high'),
    ('sales:apply_discount', 'sales', 'Aplicar descuentos', 'medium'),

    # POS Sessions
    ('pos_sessions:open', 'pos', 'Abrir caja', 'low'),
    ('pos_sessions:close', 'pos', 'Cerrar caja', 'low'),
    ('pos_sessions:read', 'pos', 'Ver sesiones de caja', 'low'),

    # Cash movements
    ('cash:deposit', 'cash', 'Registrar entradas de efectivo', 'low'),
    ('cash:withdraw', 'cash', 'Registrar retiros de efectivo', 'medium'),

    # Customers
    ('customers:create', 'customers', 'Crear clientes', 'low'),
    ('customers:read', 'customers', 'Ver clientes', 'low'),
    ('customers:update', 'customers', 'Editar clientes', 'low'),
    ('customers:delete', 'customers', 'Eliminar clientes', 'medium'),

    # Reports
    ('reports:sales', 'reports', 'Ver reportes de ventas', 'low'),
    ('reports:inventory', 'reports', 'Ver reportes de inventario', 'low'),
    ('reports:financial', 'reports', 'Ver reportes financieros', 'medium'),

    # Audit
    ('audit:read', 'audit', 'Ver logs de auditoría', 'medium'),

    # Settings
    ('settings:read', 'settings', 'Ver configuración', 'low'),
    ('settings:update', 'settings', 'Editar configuración', 'high'),
]

# Mapping: role_name -> list of permission names
ROLE_PERMISSIONS = {
    'super_admin': '__all__',
    'super_admin_support': [
        'users:read', 'branches:read', 'products:read',
        'inventory:read', 'sales:read', 'customers:read',
        'reports:sales', 'reports:inventory', 'audit:read',
        'settings:read',
    ],
    'owner': '__all_tenant__',
    'general_manager': [
        'users:create', 'users:read', 'users:update', 'users:assign_roles',
        'branches:create', 'branches:read', 'branches:update',
        'products:create', 'products:read', 'products:update', 'products:delete', 'products:import',
        'inventory:read', 'inventory:adjust', 'inventory:transfer',
        'sales:create', 'sales:read', 'sales:cancel', 'sales:refund', 'sales:apply_discount',
        'pos_sessions:open', 'pos_sessions:close', 'pos_sessions:read',
        'cash:deposit', 'cash:withdraw',
        'customers:create', 'customers:read', 'customers:update', 'customers:delete',
        'reports:sales', 'reports:inventory', 'reports:financial',
        'audit:read',
        'settings:read', 'settings:update',
    ],
    'branch_manager': [
        'users:read',
        'branches:read',
        'products:create', 'products:read', 'products:update',
        'inventory:read', 'inventory:adjust', 'inventory:transfer',
        'sales:create', 'sales:read', 'sales:cancel', 'sales:apply_discount',
        'pos_sessions:open', 'pos_sessions:close', 'pos_sessions:read',
        'cash:deposit', 'cash:withdraw',
        'customers:create', 'customers:read', 'customers:update',
        'reports:sales', 'reports:inventory',
        'settings:read',
    ],
    'supervisor': [
        'users:read',
        'branches:read',
        'products:read', 'products:update',
        'inventory:read', 'inventory:adjust',
        'sales:create', 'sales:read', 'sales:cancel', 'sales:apply_discount',
        'pos_sessions:open', 'pos_sessions:close', 'pos_sessions:read',
        'cash:deposit', 'cash:withdraw',
        'customers:create', 'customers:read', 'customers:update',
        'reports:sales',
    ],
    'cashier': [
        'products:read',
        'inventory:read',
        'sales:create', 'sales:read',
        'pos_sessions:open', 'pos_sessions:close',
        'cash:deposit',
        'customers:create', 'customers:read',
    ],
    'staff': [
        'products:read',
        'inventory:read', 'inventory:adjust',
        'customers:read',
    ],
}


class Command(BaseCommand):
    help = 'Seed initial roles and permissions'

    def handle(self, *args, **options):
        # Create permissions
        perm_objects = {}
        for name, category, display_name, risk_level in PERMISSIONS:
            perm, created = Permission.objects.get_or_create(
                name=name,
                defaults={
                    'category': category,
                    'display_name': display_name,
                    'risk_level': risk_level,
                },
            )
            perm_objects[name] = perm
            if created:
                self.stdout.write(f'  Created permission: {name}')

        all_perm_names = list(perm_objects.keys())
        # Tenant-level permissions (exclude super admin specific ones)
        tenant_perm_names = [
            n for n in all_perm_names if not n.startswith('audit:')
            or n == 'audit:read'
        ]

        # Create roles
        for name, display_name, description, hierarchy_level in ROLES:
            role, created = Role.objects.get_or_create(
                name=name,
                defaults={
                    'display_name': display_name,
                    'description': description,
                    'hierarchy_level': hierarchy_level,
                },
            )
            if created:
                self.stdout.write(f'  Created role: {display_name}')

            # Assign permissions
            mapping = ROLE_PERMISSIONS.get(name, [])
            if mapping == '__all__':
                perm_names = all_perm_names
            elif mapping == '__all_tenant__':
                perm_names = tenant_perm_names
            else:
                perm_names = mapping

            for perm_name in perm_names:
                perm = perm_objects.get(perm_name)
                if perm:
                    RolePermission.objects.get_or_create(role=role, permission=perm)

        self.stdout.write(self.style.SUCCESS(
            f'Seeded {len(ROLES)} roles and {len(PERMISSIONS)} permissions.'
        ))
