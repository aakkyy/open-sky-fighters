# Open Sky Fighters

A fighter jet flight sim that runs in the browser. 20 real aircraft, a real map of the United States, real airports, eight aircraft carriers and clickable cockpits.

Play: https://aakkyy.github.io/open-sky-fighters/

## Landings

The Landings page has 15 set landings, from a calm day at Edwards to a dead B-52 over the Hudson, and one you build yourself: aircraft, place, distance, height, wind, gusts, fog, time of day, fuel and what is broken. Every landing is scored out of 100. The aircraft are lent, so you do not have to own them.

Water is a surface you can land on. A slow, level ditching planes, floats and slowly sinks. A fast, steep or tilted one still breaks the jet.

## Google 3D cities

The game can stream Google's photorealistic 3D cities while you fly. Open Settings, then Google 3D cities, and paste a free Cesium ion token (https://ion.cesium.com). The token stays in your own browser. Never commit a token to this repository.

## Run it on your own computer

```
python3 -m http.server 8000
```

Then open http://localhost:8000 in Chrome, Edge, Firefox or Safari.

## Licences

The aircraft, cockpits, ships and most of the map come from the FlightGear community and other open sources under the GPL and similar licences. See `licences/CREDITS.txt`. If you share a copy, keep that folder with it.
