# Park artwork audit — revised

- Replaced Bryce Canyon's cool blue rock palette with a source-backed Claron Formation palette: rust, orange, salmon-pink, pale limestone, and restrained forest green.
- Bryce composition now emphasizes a dense hoodoo amphitheater and stepped rim rather than generic blue spires.
- Added a source-aware Bryce palette contract to `art-audit.js`; it now fails if the old blue rock colors return.
- Added historical style guidance: the 1938–1941 park poster program was led by the NPS Western Museum Laboratories (WML), using silkscreen production and labor funded through CCC, WPA, and NYA programs. CCC is not itself a color/style reference.
- Historical reference: https://www.nps.gov/articles/000/50-nifty-finds-39-an-nps-art-factory.htm
- Bryce geology references:
  - https://www.usgs.gov/geology-and-ecology-of-national-parks/geology-bryce-canyon-national-park
  - https://www.nps.gov/articles/nps-geodiversity-atlas-bryce-canyon-national-park.htm

## Audit limitation
The structural and Bryce palette checks can be automated. A full 65-park visual/geographic audit still needs park-by-park source-backed landmark and color contracts plus visual inspection; the bot must not mark generic or unsupported scenes as geographically approved.
