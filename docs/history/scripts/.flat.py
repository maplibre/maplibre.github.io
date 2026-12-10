# Archived from scripts/: not wired into package.json, kept for the record only (paths inside are as they were).
# Heroes, section bars and the footer: flat brand dark (#111725) or white, no glows or tints
R = 'src/styles/'

def ed(f, pairs):
    s = open(R + f).read()
    for a, b in pairs:
        assert s.count(a) == 1, (f, a[:70])
        s = s.replace(a, b)
    open(R + f, 'w').write(s)

ed('tokens.css', [
    ("  --ml-section-bar-light: color-mix(in srgb, var(--ml-gray-100) 92%, transparent);\n  --ml-section-bar-dark: color-mix(in srgb, var(--ml-navy-800) 92%, transparent);",
     "  /* Section bars are flat: white on light pages, the brand dark on dark ones (a hairline below) */\n  --ml-section-bar-light: var(--ml-white);\n  --ml-section-bar-dark: var(--ml-navy-900);"),
])
ed('pages.css', [
    ("  background: radial-gradient(60% 40% at 50% 0%, rgba(130, 180, 254, 0.16), transparent 70%), var(--ml-navy-900);\n  color: var(--ml-gray-50);\n  text-align: center;",
     "  background: var(--ml-navy-900); /* flat brand dark, like every hero */\n  color: var(--ml-gray-50);\n  text-align: center;"),
])
ed('product.css', [("  background: var(--ml-navy-950);", "  background: var(--ml-navy-900); /* flat brand dark, like every hero */")])
print('ok')
