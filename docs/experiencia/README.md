# Criterios de experiencia

Lo que toda pantalla del portal cumple, en todas las cuentas, tamaños y navegadores: un criterio por archivo en esta
carpeta. Una pantalla nueva se construye cumpliéndolos todos, y una falla se corrige como clase de problema en todo el
portal, no solo donde se señaló.

**Cómo crece.** Un criterio nuevo es un archivo nuevo, nombrado por lo que exige (`lo-vacio-lo-dice.md`), con su
`estado: vigente`, la fecha `desde` y su `origen` (de dónde sale). Sin números: dos sesiones que agregan criterios a la
vez no chocan, porque cada una crea su propio archivo. Se cita por su nombre de archivo. Un criterio que deja de valer
no se borra: cambia a `estado: retirado` y dice por qué. No hay un índice a mano: la lista es esta carpeta.

`npm run verificar` comprueba que cada archivo de aquí tenga ese encabezado.
