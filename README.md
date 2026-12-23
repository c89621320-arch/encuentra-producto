# Catálogo de productos

Busca un producto en segundos, revisa sus datos y cópialos para enviarlos por WhatsApp.

## Abrir en Windows

Haz doble clic en **`Iniciar catalogo.bat`**.

La primera vez necesita internet y puede tardar unos minutos: instala lo que falta, carga 18 productos de muestra y abre el navegador. Después abre mucho más rápido.

No cierres la ventana negra mientras uses el catálogo. Para apagarlo, ciérrala.

## Abrir desde el teléfono

1. Conecta el teléfono a la misma red Wi-Fi que la computadora.
2. Escribe en el navegador del teléfono la dirección que aparece en la ventana negra, por ejemplo `http://192.168.1.20:3000`.

Si no abre:

- Cuando Windows pregunte por el firewall, elige **Permitir acceso**.
- Revisa que la red de Windows esté marcada como **Privada**.
- Las redes Wi-Fi de invitados suelen impedir la conexión entre dispositivos.

## Instalar con comandos

Necesitas [Node.js](https://nodejs.org) 20.11 o más reciente.

```
npm install
npm run preparar
npm run seed
npm run clave
npm run build
npm start
```

| Comando | Qué hace |
| --- | --- |
| `npm install` | Instala los componentes |
| `npm run preparar` | Crea o actualiza la base de datos, sin borrar información |
| `npm run seed` | Carga los productos de muestra |
| `npm run clave` | Crea o cambia la contraseña de administración |
| `npm run build` | Prepara la aplicación |
| `npm start` | Abre la aplicación en http://localhost:3000 |

Si el puerto 3000 está ocupado: `npm start -- -p 3001`.

`npm run seed` se puede repetir. Nunca cambia un producto que ya existe, pero vuelve a crear los de muestra que hayas eliminado. El archivo `.bat` solo los carga la primera vez.

Los precios y las especificaciones de muestra son inventados. Cámbialos o elimínalos antes de atender clientes.

## Atajos de teclado

| Tecla | Catálogo | Producto |
| --- | --- | --- |
| `/` | Ir al buscador | |
| `↑` `↓` | Moverse por los resultados | |
| `Enter` | Abrir el producto | |
| `C` | | Copiar la información |
| `Esc` | Borrar la búsqueda | Volver |

## Importar y exportar con Excel

En **Administrar → Importar / Exportar**.

Columnas: `sku, nombre, descripcion, categoria, precio, precio_final, existencias, imagen, especificaciones`

- Especificaciones: `Marca: Mabe | Color: Negro`. Si un texto lleva `|`, escribe `\|`.
- Si el SKU existe, el producto se actualiza; si no, se crea. Importar nunca elimina productos.
- Una celda vacía borra ese dato opcional. Si quitas la columna completa, el dato se conserva.
- Existencias vacías no cambian las que ya tiene el producto.
- Las filas con error se omiten y aparecen en una lista con el motivo.
- En Excel guarda como **CSV UTF-8 (delimitado por comas)**.
- Si un SKU es solo números y empieza con cero, Excel le quita los ceros. Da formato de texto a esa columna.

El CSV no contiene los archivos de las imágenes, solo su dirección.

## Copia de seguridad

Todo está en la carpeta `data`: la base de datos (`catalogo.db`) y las imágenes subidas (`uploads`). Apaga el catálogo y copia esa carpeta completa a otro lugar.

## Quién puede entrar

Cada teléfono o computadora necesita tu aprobación, una sola vez:

1. La persona abre la dirección del catálogo, escribe su nombre y ve un código de 4 números.
2. Tú abres **Panel de control** en la barra negra de arriba (en el teléfono dice **Panel**; aparece al entrar con tu contraseña) y compruebas que el código sea el mismo.
3. Tocas **Aprobar** o **Rechazar**. Si apruebas, el catálogo se le abre solo.

- Quien apruebas puede buscar, ver y copiar productos. Solo tú puedes editarlos.
- **Bloquear** impide entrar a esa persona. **Desbloquear** se lo permite de nuevo. **Borrar** la quita de la lista y puede pedir acceso otra vez.
- Si alguien borra los datos de su navegador o usa otro navegador, debe pedir acceso de nuevo.
- Tú entras con la contraseña, en **Soy el administrador**.

## Contraseña

La contraseña es del administrador: abre **Administrar** y el **Panel de control**. No se la des a nadie más. A tus empleados solo apruébales el acceso.

- La primera vez, `Iniciar catalogo.bat` te pide crearla en la ventana negra.
- Para cambiarla desde la aplicación, incluso en el teléfono, usa **Cambiar contraseña** en el Panel de control. Pide la contraseña actual y cierra la sesión en los demás dispositivos.
- Si la olvidaste, abre **`Cambiar contrasena.bat`** en la computadora (o ejecuta `npm run clave`). Todas las sesiones abiertas se cierran.
- Cada dispositivo la recuerda 30 días. Para salir antes, usa **Cerrar sesión** en la barra negra de arriba (en el teléfono dice **Salir**): vuelves al catálogo y ese dispositivo queda aprobado solo para ver, con el nombre "Administrador". Si no es tuyo, bloquéalo en el Panel de control.

Quien pueda usar esta computadora puede cambiar la contraseña. La conexión es http, sin cifrar: usa una contraseña que no uses en otro lugar, una red de confianza, y no publiques la aplicación en internet.
