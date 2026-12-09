# Globe reference data

- `marnet.json`: the global maritime route network (shipping lanes) from Eurostat's
  SeaRoute project, as packaged in the MIT-licensed `searoute-js` npm package. Each entry
  is one lane segment as `[lng, lat]` points.
- `ports.json`: 1,600 sea ports with UN/LOCODE, name, city, aliases and coordinates,
  from the MIT-licensed `sea-ports` npm package. Rows are
  `[locode, name, city, aliases (| separated), lng, lat, other locodes (| separated)]`.

They are used to draw the lanes on the globe and to route ships from their last AIS
report to the destination port they broadcast.
