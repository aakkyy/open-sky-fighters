# Open Sky Fighters

A jet flight sim that runs in the browser. 31 real aircraft (fighters, bombers, airliners, Concorde, the X-15 and the X-43A), five invented craft, three powered suits, a real map of North America, 66 real airfields, eight aircraft carriers, two bases from the year 3000 and clickable cockpits.

Play: https://aakkyy.github.io/open-sky-fighters/

## Top speed

Every aircraft reaches the top speed of the real one, tested with full fuel and weapons. As in real life it only happens high up, where the air is thin. Press `1` in flight for a speed run: the autopilot climbs to the right height and accelerates. Fighters need 3 to 4 minutes, airliners 8 to 20. The X-15 and X-43A are dropped from a B-52.

## X-00 Zenith

A concept plane made for this game. Six wings fold into a dart as it speeds up, and it reaches Mach 15 at any height. It runs on a reactor, so it never needs fuel. `O` stops it in a hover from any speed, with any load. `2` changes the skin, `3` launches the two Nadir drones. It carries a railgun, two laser turrets, Ember missiles, Starfall glide weapons, and missiles and bombs from most of the other aircraft. A shield takes one crash and charges again in 12 seconds. Its physics are arcade, all the other aircraft stay realistic.

## The rest of the concept fleet

All of them hover with `O`, change skin with `2`, never need fuel and carry the same shield. They are arcade like the Zenith.

**X-02 Equinox**, a small dogfighter. The cockpit hangs level in a ring while three blades turn around it. `4` starts a drift: you keep flying one way while the nose points and shoots anywhere, even backwards. 30 G, Mach 5.

**X-01 Umbra**, a stealth bomber 52 metres wide. One press releases 24 gliders and each one takes a target of its own. A readout shows when radar could see it: only with the bays or the gear open. Nothing in the game shoots at you yet, so that is for show. Mach 6.

**X-03 Apogee**, a spaceplane. `1` takes off from any runway and climbs to space by itself in about a minute. It orbits at 400 km. `Enter` brings it down again, glowing.

**X-04 Parsec**, a starship that travels at 99% of the speed of light. Climb to space with `1`, choose the Moon, Mars, Jupiter, Saturn, Proxima Centauri, the black hole at the centre of the galaxy or the Andromeda galaxy with `U`, and go with `Enter`. The view bends and changes colour as relativity says it should, and two clocks show how much time passes on board and on Earth. Long trips are fast forwarded.

**Corona suits**: Swift (Mach 9), Titan (heavy, 40 small missiles) and Shade (turns invisible). Hold `R` to walk and run, `4` jumps, `S` lifts off, `W` comes down. Keep holding `R` in the air and you lean forward and fly. `O` stops you upright, `C` looks through the helmet.

## Bases of the year 3000

Lumen Station stands in the Pacific, Vesper Base on the Black Rock Desert in Nevada. You start on a lift under the deck. Full throttle, or `Enter`, starts the countdown and a rail throws you through seven rings. To land, come within about 3 miles and press `Enter`: the capture beam carries you down to the lift. The runways have magnetic brakes. Every aircraft that takes off by itself can use both bases.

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

The aircraft, cockpits, ships and most of the map come from the FlightGear community and other open sources under the GPL and similar licences. The X-15 model is freeware by Mike Hill. The Open Sky airline, the concept fleet, the Corona suits and the two bases of the year 3000 are invented for this game. Planet pictures are from NASA, stars from the Hipparcos catalogue. See `licences/CREDITS.txt`. If you share a copy, keep that folder with it.
