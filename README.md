# Yapita Admin de Producto

Portal interno React/Vite para administrar la red global de comercios Yapita.
Esta primera versión permite:

- autenticar administradores mediante Firebase Email/Password;
- listar y buscar comercios;
- crear un comercio, su sucursal principal y la invitación del propietario;
- activar, suspender, archivar o devolver un comercio a borrador.

## Inicio local

```bash
npm install
cp .env.example .env
npm run dev
```

El portal abre en `http://localhost:5174` y consume el backend en
`http://localhost:3000/api/v1`.

## Acceso inicial

El correo debe aparecer en `PLATFORM_ADMIN_EMAILS` dentro del `.env` del
backend y debe estar verificado en Firebase.

1. Abre el portal.
2. Selecciona **Primera vez: activar mi acceso**.
3. Crea la credencial usando el correo autorizado.
4. Abre el email de verificación.
5. Regresa e inicia sesión.

Si la cuenta ya existe pero sigue pendiente, inicia sesión y usa **Reenviar
correo de verificación**. Después de abrir el enlace, pulsa **Ya verifiqué mi
correo** para renovar el token Firebase.

También se puede usar el custom claim Firebase `platform_admin: true` en lugar
de la allowlist para entornos administrados.

## Alta de comercios

`POST /admin/businesses` crea de forma transaccional:

1. `businesses`;
2. `business_locations` para la sucursal principal;
3. `business_users` para el propietario, si todavía no existe;
4. `business_user_assignments` con rol `owner`;
5. `business_user_locations`;
6. una entrada de `audit_log`.

La contraseña del propietario no se solicita ni se guarda. El propietario
activa el correo invitado desde el panel de negocios y Firebase administra su
contraseña.
