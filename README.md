# Simulación de un estanque

Una pareja de ranas vive en un estanque. Nadie las dirige: cada una decide en cada momento según su sed, su hambre, el frío y el peligro. Tú cambias el lugar (agua, rocas, plantas) y miras qué hacen.

**Verla funcionando:** https://sthefanyvillafranca.github.io/simulacion-estanque/

## Qué tiene

- Ranas que beben, cazan insectos, crían, se aletargan en la sequía e hibernan en invierno.
- Un estanque y charcas que se llenan con la lluvia y se secan en verano.
- Una culebra que caza, y ranas que huyen y se esconden.
- Ranas que llegan de otros estanques de los alrededores.
- Un calendario con día, noche y estaciones.
- Un mapa con escala real: mide 96 × 56 metros.
- La historia de cada mundo en gráficas: cuántas ranas hay cada día, cuánta agua y cuánta comida.
- El mundo se guarda solo en tu navegador.

## Experimentos

- [¿Y si la sequía llega en verano?](https://sthefanyvillafranca.github.io/simulacion-estanque/sequia-verano.html): la misma sequía con el aire de abril y con el de julio, en 4.800 mundos simulados.

## Cómo ejecutarla

Abre `index.html` en un navegador. No necesita servidor ni instalar nada.

## Cómo está hecha

```
src/motor/      El motor de la simulación. No sabe nada de la pantalla.
src/especies/   Una ficha por especie, con todos sus números.
web/            La pantalla: el mapa, los paneles y las gráficas de la historia.
herramientas/   Une el motor y la pantalla en un solo archivo.
```

JavaScript sin dependencias. Para volver a generar `index.html` después de cambiar algo hace falta Node 22 o superior:

```bash
node herramientas/empaquetar.mjs
```

## Autora

Sthefany Villafranca
