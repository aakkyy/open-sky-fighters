# Open Sky Fighters

A jet flight sim that runs in the browser. 31 real aircraft (fighters, bombers, airliners, Concorde, the X-15 and the X-43A), a real map of North America, 66 real airfields, eight aircraft carriers and clickable cockpits.

Play: https://aakkyy.github.io/open-sky-fighters/

## Top speed

Every aircraft reaches the top speed of the real one, tested with full fuel and weapons. As in real life it only happens high up, where the air is thin. Press `1` in flight for a speed run: the autopilot climbs to the right height and accelerates. Fighters need 3 to 4 minutes, airliners 8 to 20. The X-15 and X-43A are dropped from a B-52.

## Airline traffic

Airliners land, take off and cross overhead around the big airports. Settings, Sound and flight, turns them off.

## Landings

The Landings page has 20 set landings, from a calm day at Edwards to an A320 without engines over the Hudson, and one you build yourself: aircraft, place, distance, height, wind, gusts, fog, time of day, fuel and what is broken. Every landing is scored out of 100. The aircraft are lent, so you do not have to own them.

Water is a surface you can land on. A slow, level ditching planes, floats and slowly sinks. A fast, steep or tilted one still breaks the jet.

## Google 3D cities

The game can stream Google's photorealistic 3D cities while you fly. Open Settings, then Google 3D cities, and paste a free Cesium ion token (https://ion.cesium.com). The token stays in your own browser. Never commit a token to this repository.

## Run it on your own computer

```
python3 -m http.server 8000
```

Then open http://localhost:8000 in Chrome, Edge, Firefox or Safari.

## Licences

The aircraft, cockpits, ships and most of the map come from the FlightGear community and other open sources under the GPL and similar licences. The X-15 model is freeware by Mike Hill. The Open Sky airline is invented. See `licences/CREDITS.txt`. If you share a copy, keep that folder with it.
