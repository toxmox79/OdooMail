# Odoo Report Designer (PWA)

Eigenständige, offline-fähige **Progressive Web App (PWA)** zum visuellen Entwerfen und Exportieren von Odoo QWeb-Reports (`ir.actions.report` & QWeb-Templates).

## Enthaltene Dateien
- `index.html` – Hauptoberfläche mit A4-Arbeitsfläche, Baustein-Palette und Eigenschaften-Inspektor
- `styles.css` – Responsive Styling inkl. A4-Druck-/PDF-Layout (`@media print`)
- `app.js` – Drag-&-Drop-Editor, Vorlagen (`sale.order`, `account.move`), Live-QWeb-XML-Generator & LocalStorage-Auto-Save
- `manifest.json` – PWA Web-App-Manifest für Desktop- und Mobil-Installation
- `sw.js` – Service Worker für vollständige Offline-Nutzung
- `icons/` – Vektor-App-Icons (192x192 & 512x512)

## Start & Installation als PWA
Da Browser Service Worker aus Sicherheitsgründen nur über `http://localhost` oder `https://` ausführen, starte den Ordner über einen lokalen Webserver:

```bash
# Mit Python
python3 -m http.server 8080

# Oder mit Node.js / npx
npx serve .
```

Öffne anschließend `http://localhost:8080` im Browser (Chrome, Edge, Safari) und klicke in der Adressleiste oder oben rechts auf **„App installieren“**.
