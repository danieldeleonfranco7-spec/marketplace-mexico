# Marketplace México

Plataforma web para comercializar productos dentro de México. Los vendedores publican productos y los compradores consultan el catálogo, buscan, agregan al carrito y generan solicitudes de compra.

## Objetivo
Demostrar el desarrollo de una aplicación web funcional con backend, frontend, base de datos PostgreSQL e integración de imágenes mediante Google Drive institucional.

## Tecnologías
- Frontend: HTML5, CSS3, JavaScript, Bootstrap CDN
- Backend: Node.js + Express
- Base de datos: PostgreSQL
- Imágenes: Google Drive (URLs públicas)
- Control de versiones: Git + GitHub

## Requisitos
- Node.js 18+
- PostgreSQL 13+

## Instalación
```bash
# 1. Crear base de datos
psql -U postgres -f database/create_database.sql
psql -U postgres -d marketplace_mexico -f database/data.sql

# 2. Backend
cd backend
npm install
npm start
```

## Configuración
Editar `backend/db.js` con las credenciales locales de PostgreSQL.

### Configuración de Google Drive
Crear carpeta pública en Google Drive con las imágenes de producto y usar el enlace público como `imagen_url` de cada producto.

## Usuarios de prueba
| Rol | Correo | Contraseña |
|-----|--------|------------|
| Admin | admin@marketplace.mx | (definida en data.sql) |
| Comprador | cliente@marketplace.mx | (definida en data.sql) |

## Funcionalidades
- Catálogo de productos con búsqueda y filtros
- Detalle de producto
- Carrito de compras
- Generación de pedidos
- Panel de administración

## Capturas de pantalla
(Agregar capturas)

## URL de implementación
(Despliegue local) — ejecutar `cd backend && npm start` y abrir http://localhost:3000

## Repositorio
https://github.com/danieldeleonfranco7-spec/marketplace-mexico