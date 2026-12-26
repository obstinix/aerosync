# Sources of the maps in this folder

- `height.png`: [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) (Terrarium format), cut to the coastline of Natural Earth.
- `albedo.jpg`: NASA Blue Marble Next Generation, through [NASA GIBS](https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api).
- `lights.jpg`: NASA Black Marble 2016, through NASA GIBS. Lamps along political borders are removed, using [Natural Earth](https://www.naturalearthdata.com/) boundaries as the mask.

`build.py` makes all three from the downloaded originals.
