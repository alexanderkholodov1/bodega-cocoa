# Trabajo en curso

Una pieza de trabajo por archivo, con su estado en el encabezado (`estado: pendiente | en curso | hecha | descartada`),
lo que necesita antes (`necesita`) y de dónde sale (`origen`). Quien toma una pieza pone `estado: en curso` en el commit
en que empieza, y `hecha` en el commit que la termina, junto con su código y su spec. Una pieza nueva es un archivo
nuevo, sin número: varias sesiones trabajan a la vez sin tocar el archivo de otra. No hay lista a mano: el estado de
todo se lee en los encabezados de esta carpeta.

`npm run verificar` comprueba que cada archivo de aquí tenga ese encabezado.
