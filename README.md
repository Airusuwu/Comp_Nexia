# Nexia

Nexia es una propuesta de interfaz accesible y amigable para aprender a
programar mediante pseudocódigo. Su objetivo es presentar las acciones, el
editor, las estructuras del lenguaje y los resultados de una forma clara para
personas con distintos niveles de experiencia.

## Estado del proyecto

Al abrir Nexia, la bienvenida ofrece entrar al editor o seguir un minitutorial
de seis pasos. Puedes avanzar con las flechas, silenciar la voz y salir con
**Escape**. Con la preferencia de movimiento reducido, la pregunta aparece de
inmediato. La voz depende del navegador.

El editor permite escribir, seleccionar y pegar código, con numeración de
líneas. El botón existente Ejecutar o `Ctrl+Enter` envía el texto al backend;
realiza análisis léxico, sintáctico y semántico y ejecuta el programa si es válido.
La terminal muestra las salidas de Escribir, el estado real
de la solicitud y los errores, sin borrar el contenido del editor.

El botón **Abrir archivo** permite seleccionar un `.txt` UTF-8 de hasta 64 KiB,
con confirmación antes de reemplazar contenido. Guardar descarga
el código como `programa-nexia.txt`. Los botones Reducir texto y Aumentar texto ajustan
el tamaño de código y resultados en pasos de 25 %, entre 100 % y 200 %.
Al cambiar el tamaño, aparece en el centro un mensaje con el porcentaje y los
límites durante 3 segundos.
Escuchar resultado lee en voz alta los resultados y diagnósticos de la última
ejecución; vuelve a pulsar el botón para detener la lectura. Requiere que el
navegador admita voz.
Leer solicita datos dentro de la terminal; Enter o Enviar confirma. Escape o Detener
interrumpen la ejecución.

En el panel **Acciones**, **Dictar código** activa el micrófono y escribe en
el editor en la posición del cursor. Puedes decir «abrir comillas», «cerrar comillas», «nueva línea» o
«flecha de asignación» para escribir los signos y saltos correspondientes.
Pulsa **Escape** en el editor o **Detener dictado** para apagar el micrófono.
Un aviso breve en el centro de la pantalla indica cuándo empieza y termina.
Para corregir el código por voz, di «borrar palabra», «borrar línea» o
«borrar selección» como un comando separado.
Requiere un navegador compatible y permiso de micrófono. El navegador puede
usar un servicio de reconocimiento de voz en línea.
Consulta las palabras reservadas y frases para dictar signos en la
[guía de programación](docs/guias/guia-programacion.md#14-dictar-código-en-el-editor).

El selector **Tema**, en la cabecera, permite elegir **Clásico** o **Blanco y
negro**. Nexia recuerda la elección en el navegador. Usa **Tab** para llegar
al selector y las **flechas** para cambiar de opción.

Los atajos están visibles junto a los botones del panel **Acciones**.

| Acción | Atajo |
| --- | --- |
| Ejecutar | Ctrl + Enter |
| Detener la ejecución | Esc |
| Escuchar o detener la lectura | F2 |
| Activar o detener el dictado | F8 |
| Reducir texto | Alt + − |
| Aumentar texto | Alt + + |
| Abrir archivo .txt | Ctrl + Alt + O |
| Guardar como .txt | Ctrl + S |

Con el dictado activo, **Esc** detiene el micrófono. Los atajos anteriores
**Ctrl + Mayús + Enter** y **Ctrl + Alt + D** también siguen disponibles.

## Estructura principal

```text
Comp_Nexia/
├── frontend/
│   ├── index.html
│   └── assets/
│       ├── css/
│       ├── images/
│       ├── icons/
│       └── fonts/
├── backend/
├── docs/
└── README.md
```

## Inicio rápido

### Requisitos y dependencias

- Node.js **24.x, versión mínima 24.11.1**, con npm incluido.
- Git para clonar el repositorio (o descargar y descomprimir el código).
- Navegador de escritorio; las pruebas actuales se centran en PC.
- Acceso al repositorio de GitHub para obtener el código.

No requiere paquetes externos, base de datos, Python, framework, archivo .env
ni compilación previa. **No es necesario ejecutar npm install**.

### Descargar e iniciar en Windows

En PowerShell, para una copia nueva de la primera versión funcional:

```powershell
git clone https://github.com/Airusuwu/Comp_Nexia.git
cd Comp_Nexia
node --version
npm.cmd --version
npm.cmd --prefix backend start
```

Si ya tienes el proyecto, abre una terminal en su carpeta raíz y ejecuta solo
el comando start.

Abre **http://127.0.0.1:3000/** y deja la terminal del servidor abierta.
El mismo servidor sirve frontend y backend; no necesitas Live Server.
En una terminal que no sea PowerShell puedes usar `npm` en lugar de `npm.cmd`.

### Ejecutar un programa

El programa precargado suma dos números y muestra un mensaje según el resultado. Para
probar la entrada por terminal, reemplázalo por este programa:

```text
Inicio
Definir a, b Como ENTERO
Escribir "Ingresa el primer número:"
Leer a
Escribir "Ingresa el segundo número:"
Leer b
Escribir "La suma es: ", a + b
Fin
```

Pulsa **Ejecutar** o **Ctrl+Enter**. Escribe los datos en la terminal de Nexia
y confirma con Enter o Enviar. Si introduces 3 y 4, debe mostrar 7.
Usa `<-` para asignar, no la flecha `←`. Detener o Escape en el campo de
entrada cancela el programa; no apaga el servidor.

### Comprobar y detener

Desde otra terminal en la raíz:

```powershell
npm.cmd --prefix backend run check
Invoke-RestMethod http://127.0.0.1:3000/api/health
```

Check comprueba la sintaxis de los módulos; no sustituye pruebas funcionales.
Para apagar el servidor, pulsa **Ctrl+C en la terminal donde ejecutaste start**.

### Problemas habituales

- **node no se reconoce:** instala la versión requerida y vuelve a abrir la terminal.
- **npm.ps1 bloqueado:** usa `npm.cmd`; no hace falta cambiar políticas de PowerShell.
- **Puerto 3000 ocupado (EADDRINUSE):** detén tu instancia anterior con Ctrl+C;
  no cierres procesos ajenos. El arranque normal usa el puerto fijo 3000.
- **Fallo de comunicación:** comprueba que start siga activo y que abriste la URL
  del servidor, no index.html directamente ni otro puerto de una sesión anterior.
- **Página desactualizada:** copia primero tu código y luego pulsa Ctrl+Shift+R.
  Guarda antes tu código como .txt, porque recargar pierde la edición actual.
