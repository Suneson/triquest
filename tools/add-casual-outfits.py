"""add-casual-outfits.py: writes the 28 Nov and round-2 (30 Nov) outfits into the app, for whichever bodies have a built model.

    python tools/add-casual-outfits.py

Reads models/chars/<id>-<male|female>.glb and rewrites the block between the CASUAL markers in
js/core/wardrobe.js, the card colours in js/app/wardrobe-view.js and the names in both locales.
Run it again after building more outfits (tools/build-characters.mjs): only built ones are listed.
"""
import os, re, json

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHARS = os.path.join(HERE, 'models', 'chars')

# id: (en, es, top colour, bottom colour)
OUTFITS = {
    # the 11 street outfits (Characters/Photos/Outfits/CLOTHES)
    'bomber-cargo': ('Bomber & cargo', 'Bómber y cargo', '#22252B', '#6E7F5A'),
    'diamond-tank': ('Diamond tank', 'Tirantes rombo', '#E86FA8', '#9DB8D9'),
    'blue-hoodie': ('Blue hoodie', 'Sudadera azul', '#2F63C4', '#1C1F26'),
    'teal-singlet': ('Teal singlet', 'Camiseta turquesa', '#1F9A9A', '#C9CED6'),
    'long-coat': ('Long coat', 'Abrigo largo', '#1C1F26', '#2A2F3A'),
    'moske-tracksuit': ('MOSKE tracksuit', 'Chándal MOSKE', '#15171C', '#15171C'),
    'leather-camo': ('Leather & camo', 'Cuero y camuflaje', '#6B4A33', '#6E7254'),
    'green-leather': ('Green leather', 'Cuero verde', '#3D8A4A', '#15171C'),
    'striped-shirt': ('Striped shirt', 'Camisa de rayas', '#EDE6D3', '#1C1F26'),
    'stone-set': ('Stone set', 'Conjunto piedra', '#B8AE92', '#B8AE92'),
    'maroon-hoodie': ('Maroon hoodie', 'Sudadera granate', '#7A2333', '#C9CED6'),
    # casual base wear (casual-outfits.csv): some for both bodies, some for one
    'oversized-hoodie-joggers': ('Big hoodie & joggers', 'Sudadera ancha y jogger', '#9AA0AA', '#3B4250'),
    'skate-tee-cargo': ('Skate tee & cargo', 'Camiseta skate y cargo', '#2A2D33', '#B8A77E'),
    'flannel-layers': ('Flannel layers', 'Franela por capas', '#B33A3A', '#8FB3D9'),
    'puffer-sweats': ('Puffer & sweats', 'Plumífero y chándal', '#6EA8FF', '#22304F'),
    'varsity-jacket': ('Varsity jacket', 'Chaqueta universitaria', '#16264D', '#15171C'),
    'coach-jacket-shorts': ('Coach jacket', 'Chaqueta de entrenador', '#5E6B45', '#15171C'),
    'basketball-jersey': ('Hoops jersey', 'Camiseta de baloncesto', '#F4F6FA', '#16264D'),
    'overalls': ('Dungarees', 'Peto vaquero', '#D9A94A', '#7FA3CC'),
    'track-jacket-wide': ('Retro track', 'Chándal retro', '#1F9A9A', '#15171C'),
    'anorak': ('Anorak', 'Anorak', '#E8792E', '#7E8592'),
    'knit-sweater-chinos': ('Chunky knit', 'Jersey grueso', '#EDE6D3', '#C9BEA0'),
    'camp-shirt-shorts': ('Camp shirt', 'Camisa de verano', '#1F9A9A', '#D8C9A6'),
    'zip-fleece': ('Sherpa fleece', 'Forro sherpa', '#F1ECE1', '#6B4A33'),
    'windbreaker-colourblock': ('Colour-block windbreaker', 'Cortavientos de colores', '#16264D', '#15171C'),
    'longsleeve-layer': ('Layered tees', 'Camisetas por capas', '#2A2D33', '#7E8592'),
    'shacket': ('Shirt jacket', 'Sobrecamisa', '#7A5236', '#3D5236'),
    'rugby-shirt': ('Rugby shirt', 'Camiseta de rugby', '#16264D', '#C9CED6'),
    'tie-dye': ('Tie-dye tee', 'Camiseta tie-dye', '#6A5ACD', '#15171C'),
    'quarter-zip': ('Quarter-zip', 'Jersey de cremallera', '#8FAF8A', '#3B4250'),
    'denim-jacket-sweats': ('Denim & sweats', 'Vaquera y chándal', '#8FB3D9', '#15171C'),
    'gilet-layer': ('Puffer gilet', 'Chaleco acolchado', '#15171C', '#7A2333'),
    'bowling-shirt': ('Bowling shirt', 'Camisa de bolos', '#EDE6D3', '#15171C'),
    'cropped-hoodie-cargo-shorts': ('Cropped hoodie', 'Sudadera corta', '#6EA8FF', '#5E6B45'),
    'graphic-tee-parachute': ('MOSKE tee & parachute', 'Camiseta MOSKE y paracaídas', '#F4F6FA', '#A9AEB6'),
    'workwear-jacket': ('Work jacket', 'Chaqueta de trabajo', '#B89466', '#22304F'),
    'mesh-jersey-layer': ('Mesh jersey', 'Camiseta de malla', '#C8323C', '#15171C'),
    'hiking-fleece': ('Hiking fleece', 'Forro de montaña', '#1F9A9A', '#C9BEA0'),
    'sweater-vest': ('Sweater vest', 'Chaleco de punto', '#16264D', '#7E8592'),
    'full-sweatsuit': ('Lilac sweatsuit', 'Chándal lila', '#B9A3D6', '#B9A3D6'),
    'kimono-jacket': ('Kimono jacket', 'Chaqueta kimono', '#16264D', '#15171C'),
    'boyfriend-tee-cargo': ('Big tee & cargo', 'Camiseta ancha y cargo', '#F4F6FA', '#6E7F5A'),
    'flannel-wide-jeans': ('Flannel & wide jeans', 'Franela y vaquero ancho', '#3D8A4A', '#8FB3D9'),
    'track-set': ('Burgundy track set', 'Chándal burdeos', '#7A2333', '#7A2333'),
    'knit-sweater-wide': ('Knit & wide trousers', 'Punto y pantalón ancho', '#8FAF8A', '#EDE6D3'),
    'sherpa-fleece': ('Cream sherpa', 'Sherpa crema', '#F1ECE1', '#6B4A33'),
    'windbreaker': ('Windbreaker', 'Cortavientos', '#1F9A9A', '#15171C'),
    'shacket-hoodie': ('Shacket & hoodie', 'Sobrecamisa y sudadera', '#7E8592', '#2A2D33'),
    'tie-dye-sweatsuit': ('Tie-dye sweatsuit', 'Chándal tie-dye', '#E86FA8', '#6EA8FF'),
    'quarter-zip-wide': ('Quarter-zip & wide', 'Cremallera y ancho', '#F1ECE1', '#16264D'),
    'anorak-cargo': ('Yellow anorak', 'Anorak amarillo', '#E8C02E', '#7E8592'),
    # sport kit (sport-outfits.csv): gym, swimming, cycling, running; a design per body, same id
    'gym-tank-shorts': ('Gym tank', 'Camiseta de gimnasio', '#9AA0AA', '#16264D'),
    'compression-set': ('Compression set', 'Conjunto de compresión', '#15171C', '#6EA8FF'),
    'lifting-singlet': ('Lifting singlet', 'Maillot de halterofilia', '#16264D', '#6EA8FF'),
    'cutoff-hoodie': ('Cut-off hoodie', 'Sudadera sin mangas', '#3B4250', '#15171C'),
    'red-training': ('Red training', 'Entreno rojo', '#C8323C', '#9AA0AA'),
    'swim-jammers': ('Swim jammers', 'Bañador jammer', '#16264D', '#6EA8FF'),
    'race-swimsuit': ('Race swimsuit', 'Bañador de competición', '#15171C', '#F4F6FA'),
    'rash-guard': ('Rash guard', 'Licra de surf', '#1F9A9A', '#16264D'),
    'tri-wetsuit': ('Tri wetsuit', 'Neopreno de triatlón', '#15171C', '#6EA8FF'),
    'swim-parka': ('Swim parka', 'Parka de natación', '#16264D', '#16264D'),
    'road-kit': ('Road kit', 'Equipación de carretera', '#16264D', '#15171C'),
    'chevron-kit': ('Chevron kit', 'Equipación chevron', '#F4F6FA', '#1F9A9A'),
    'winter-cycling': ('Winter cycling', 'Ciclismo de invierno', '#3B4250', '#E8792E'),
    'mtb-kit': ('MTB kit', 'Equipación MTB', '#6E7F5A', '#9AA0AA'),
    'sprint-skinsuit': ('Sprint skinsuit', 'Mono de velocidad', '#C8323C', '#F4F6FA'),
    'race-singlet': ('Race singlet', 'Camiseta de carrera', '#F4F6FA', '#16264D'),
    'trail-kit': ('Trail kit', 'Equipación de trail', '#E8792E', '#6EA8FF'),
    'winter-run': ('Winter run', 'Carrera de invierno', '#15171C', '#6EA8FF'),
    'teal-tempo': ('Teal tempo', 'Tempo turquesa', '#1F9A9A', '#15171C'),
    'rain-shell-run': ('Rain shell', 'Chubasquero de running', '#B5D334', '#15171C'),
    # round 2 (outfits-round2.csv, 30 Nov): smart casual, dresses, and cycling/swim/tri/run kit
    'club-blazer': ('Club blazer', 'Blazer del club', '#16264D', '#C9BEA0'),
    'linen-summer': ('Linen summer', 'Lino de verano', '#F4F6FA', '#8FB3D9'),
    'cable-polo': ('Knitted polo', 'Polo de punto', '#EDE6D3', '#16264D'),
    'harrington': ('Harrington jacket', 'Chaqueta Harrington', '#C9B48A', '#22304F'),
    'club-cardigan': ('Shawl cardigan', 'Cárdigan de solapa', '#16264D', '#3B4250'),
    'grand-tour-leader': ("Leader's jersey", 'Maillot de líder', '#F2D23C', '#15171C'),
    'climber-polka': ("Climber's polka dots", 'Maillot de lunares', '#F4F6FA', '#15171C'),
    'aero-skinsuit': ('Time-trial skinsuit', 'Mono de contrarreloj', '#16264D', '#6EA8FF'),
    'gravel-kit': ('Gravel kit', 'Equipación gravel', '#B5562B', '#5E6B45'),
    'national-champ': ("Champion's jersey", 'Maillot de campeón', '#F4F6FA', '#15171C'),
    'rain-cape-kit': ('Rain jersey', 'Maillot de lluvia', '#4F8FD9', '#15171C'),
    'track-pursuit': ('Track skinsuit', 'Mono de pista', '#6EA8FF', '#16264D'),
    'retro-wool': ('Retro wool', 'Lana retro', '#EDE6D3', '#15171C'),
    'sprint-jammers': ('Sprint jammers', 'Jammer de velocidad', '#EEC9B2', '#16264D'),
    'swim-brief-classic': ('Square-leg trunks', 'Bañador clásico', '#EEC9B2', '#16264D'),
    'open-water-sleeveless': ('Open-water wetsuit', 'Neopreno de aguas abiertas', '#15171C', '#15171C'),
    'swim-deck-hoodie': ('Deck jacket', 'Chaqueta de equipo', '#16264D', '#15171C'),
    'lifeguard': ('Lifeguard', 'Socorrista', '#C8323C', '#C8323C'),
    'water-polo': ('Water polo', 'Waterpolo', '#EEC9B2', '#16264D'),
    'coastal-rash': ('Coastal rash guard', 'Licra costera', '#6EA8FF', '#16264D'),
    'tri-suit-navy': ('Navy tri suit', 'Tritraje marino', '#16264D', '#16264D'),
    'tri-suit-tropic': ('Tropic tri suit', 'Tritraje tropical', '#1F9A9A', '#1F9A9A'),
    'ironman-finisher': ('Finisher tri suit', 'Tritraje finisher', '#15171C', '#15171C'),
    'track-singlet': ('Track singlet', 'Camiseta de pista', '#6EA8FF', '#16264D'),
    'marathon-mesh': ('Marathon mesh', 'Malla de maratón', '#F07A2A', '#15171C'),
    'club-blazer-skirt': ('Blazer & skirt', 'Blazer y falda', '#16264D', '#EDE6D3'),
    'summer-dress': ('Summer dress', 'Vestido de verano', '#6EA8FF', '#6EA8FF'),
    'tennis-dress': ('Tennis dress', 'Vestido de tenis', '#F4F6FA', '#F4F6FA'),
    'wrap-dress': ('Wrap dress', 'Vestido cruzado', '#16264D', '#16264D'),
    'knit-dress': ('Knit dress', 'Vestido de punto', '#EDE6D3', '#EDE6D3'),
}
START, END = '  // ---- CASUAL (tools/add-casual-outfits.py) ----', '  // ---- /CASUAL ----'


def built():
    out = {}
    for oid in OUTFITS:
        bodies = [b for b in ('male', 'female') if os.path.exists(os.path.join(CHARS, f'{oid}-{b}.glb'))]
        if bodies: out[oid] = bodies
    return out


def between(text, a, b, new):
    i, j = text.index(a), text.index(b)
    return text[:i] + new + text[j:]


def main():
    have = built()
    # wardrobe.js
    p = os.path.join(HERE, 'js', 'core', 'wardrobe.js')
    s = open(p, encoding='utf-8').read()
    lines = [START + '\n'] + [f"  {{ id: '{oid}', kind: 'shop', for: CLASSES, {'only: true, ' if len(bodies) == 1 else ''}models: madeFor('{oid}', {', '.join(repr(b) for b in bodies)}) }},\n"
                              for oid, bodies in have.items()]
    s = between(s, START, END, ''.join(lines))
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    # card colours
    p = os.path.join(HERE, 'js', 'app', 'wardrobe-view.js')
    s = open(p, encoding='utf-8').read()
    a, b = '/* CASUAL colours */', '/* /CASUAL colours */'
    body = ' '.join(f"'{oid}': ['{OUTFITS[oid][2]}', '{OUTFITS[oid][3]}']," for oid in have)
    s = between(s, a, b, a + ' ' + body + ' ')
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    # names: after "clan-champion" in wardrobe.outfit of each locale
    for lang, k in (('en', 0), ('es', 1)):
        p = os.path.join(HERE, 'js', 'core', 'locales', f'{lang}.js')
        s = open(p, encoding='utf-8').read()
        s = re.sub(r'\n {6}"(%s)": "[^"\n]*",?(?=\n)' % '|'.join(map(re.escape, OUTFITS)), '', s)  # old lines
        m = re.search(r'(\n\s*"clan-champion": "[^"]*"),?', s)
        add = ''.join(f',\n      {json.dumps(oid)}: {json.dumps(OUTFITS[oid][k], ensure_ascii=False)}' for oid in have)
        s = s[:m.end(1)] + add + s[m.end(0):]
        open(p, 'w', encoding='utf-8', newline='\n').write(s)
    male = sum('male' in b for b in have.values()); female = sum('female' in b for b in have.values())
    print(f'{len(have)} outfits: {male} with a male model, {female} with a female model')
    missing = [o for o in OUTFITS if o not in have]
    if missing: print('not built yet:', ' '.join(missing))


if __name__ == '__main__':
    main()
