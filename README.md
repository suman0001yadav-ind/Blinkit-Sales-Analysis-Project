# Blinkit Sales Analysis Dashboard

This project was extracted from the uploaded `Blinkit Sales Analysis.html`.

## Project files

- `index.html` — dashboard page structure
- `css/style.css` — styling and responsive layout
- `js/app.js` — dashboard logic, CSV parsing, filters, charts, reports and metrics
- `Blinkit_Sales_Analysis_Original.html` — original single-file version

## How to run

1. Extract the ZIP file.
2. Open the project folder in VS Code.
3. Open `index.html` in a browser (or use the VS Code Live Server extension).

## External libraries

The original project loads these libraries from CDN links in the HTML:
- Chart.js 4.4.1
- PapaParse 5.4.1

An internet connection is needed for those CDN libraries to load. They are referenced by the project, not bundled locally in this ZIP.

## Data

The dashboard starts with 5,000 generated demo orders. Use **Upload CSV** to analyze your own CSV file. The CSV needs a sales/revenue column such as `order_value`, `Sales`, `Revenue`, or `Amount`; other columns are mapped when their names match the supported aliases in `js/app.js`.
