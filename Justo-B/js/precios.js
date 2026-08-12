// ==========================================
// MÓDULO DE CONTROL DE PRECIOS Y PROVEEDORES
// ==========================================

// Función auxiliar para convertir las fechas feísimas de Google Sheets en YYYY-MM
function normalizarObjetoPrecio(item) {
    let nuevoObjeto = {};
    
    Object.keys(item).forEach(key => {
        let claveLimpia = key.trim();
        
        // Si la clave tiene formato de fecha de Google Sheets
        if (claveLimpia.includes("00:00:00") || (!isNaN(Date.parse(claveLimpia)) && claveLimpia.length > 15)) {
            let fecha = new Date(claveLimpia);
            if (!isNaN(fecha.getTime())) {
                let mes = String(fecha.getMonth() + 1).padStart(2, '0');
                let anio = fecha.getFullYear();
                claveLimpia = `${anio}-${mes}`; // Ejemplo: 2026-03
            }
        }
        
        nuevoObjeto[claveLimpia] = item[key];
    });
    
    return nuevoObjeto;
}

window.graficosPrecios = window.graficosPrecios || {};

const ModuloPrecios = {
    datos: [],
    promediosTotales: {},
    mesesDisponibles: [],
    instanciasCharts: {},

    async iniciar() {
        if (!window.datosDashboard) {
            if (typeof cargarDatos === "function") {
                await cargarDatos();
            }
        }

        // 1. Mapeamos y normalizamos las claves de fechas feísimas
        const rawPrecios = (window.datosDashboard && window.datosDashboard.precios) ? window.datosDashboard.precios : [];
        this.datos = rawPrecios.map(item => normalizarObjetoPrecio(item));

        if (this.datos.length === 0) {
            console.warn("⚠️ No se encontraron datos en datosDashboard.precios");
            return;
        }

        this.procesarEstructuraDatos();
        this.cargarFiltroFechas();
        this.actualizar();
    },

    limpiarPorcentaje(valor) {
        if (valor === null || valor === undefined || valor === "") return 0;
        if (typeof valor === "number") return valor * (valor <= 1 && valor >= -1 ? 100 : 1); // Si viene en decimal (0.05 -> 5%)
        
        let s = valor.toString().trim().replace("%", "").replace(",", ".");
        const num = parseFloat(s);
        return isNaN(num) ? 0 : num;
    },

    procesarEstructuraDatos() {
        if (this.datos.length === 0) return;

        // Extraer nombres de columnas que son meses (YYYY-MM o texto)
        const primeraFila = this.datos[0];
        const columnasExcluidas = ["Proveedor", "Producto", "Sector", "FECHA", "MES", "AÑO"];

        this.mesesDisponibles = Object.keys(primeraFila).filter(k => {
            const min = k.toLowerCase().trim();
            return !columnasExcluidas.some(ex => min.includes(ex.toLowerCase())) && k.length >= 4;
        }).sort();

        // Extraer las filas de promedios consolidados
        this.datos.forEach(row => {
            const prod = (row.Producto || row.Proveedor || "").toLowerCase();
            if (prod.includes("promedio aumentos gral. cocina") || prod.includes("promedio cocina")) {
                this.promediosTotales.cocina = row;
            } else if (prod.includes("salon") || prod.includes("promedio aumentos gral. salon")) {
                this.promediosTotales.salon = row;
            } else if (prod.includes("promedio gral") || prod.includes("promedio general")) {
                this.promediosTotales.general = row;
            }
        });
    },

    cargarFiltroFechas() {
        const select = document.getElementById("selectFechaPrecios");
        if (!select) return;

        select.innerHTML = "";
        this.mesesDisponibles.forEach(mes => {
            select.innerHTML += `<option value="${mes}">${mes}</option>`;
        });

        // Seleccionar por defecto el último mes cargado
        if (this.mesesDisponibles.length > 0) {
            select.value = this.mesesDisponibles[this.mesesDisponibles.length - 1];
        }

        select.onchange = () => this.actualizar();

        const inputBuscar = document.getElementById("buscarProductoPrecio");
        if (inputBuscar) {
            inputBuscar.oninput = () => this.crearTabla(select.value, inputBuscar.value.toLowerCase());
        }
    },

    actualizar() {
        const mesSeleccionado = document.getElementById("selectFechaPrecios")?.value || this.mesesDisponibles[0];
        if (!mesSeleccionado) return;

        this.actualizarKPIs(mesSeleccionado);
        this.crearGraficoEvolucion();
        this.crearTopAumentos(mesSeleccionado);
        this.crearRankingProveedores(mesSeleccionado);
        this.crearTabla(mesSeleccionado);
    },

    actualizarKPIs(mes) {
        let pctCocina = 0;
        let pctSalon = 0;
        let pctGeneral = 0;

        if (this.promediosTotales.cocina) pctCocina = this.limpiarPorcentaje(this.promediosTotales.cocina[mes]);
        if (this.promediosTotales.salon) pctSalon = this.limpiarPorcentaje(this.promediosTotales.salon[mes]);
        if (this.promediosTotales.general) pctGeneral = this.limpiarPorcentaje(this.promediosTotales.general[mes]);

        const elemCocina = document.getElementById("kpiCocina");
        const elemSalon = document.getElementById("kpiSalon");
        const elemGeneral = document.getElementById("kpiGeneral");

        if (elemCocina) elemCocina.innerText = `${pctCocina.toFixed(1)}%`;
        if (elemSalon) elemSalon.innerText = `${pctSalon.toFixed(1)}%`;
        if (elemGeneral) elemGeneral.innerText = `${pctGeneral.toFixed(1)}%`;

        // Buscar el producto con mayor aumento individual en el mes
        let maxProd = null;
        let maxVal = -Infinity;

        this.datos.forEach(row => {
            const prodName = row.Producto;
            const provName = row.Proveedor;
            if (!prodName || prodName.toLowerCase().includes("promedio")) return;

            const val = this.limpiarPorcentaje(row[mes]);
            if (val > maxVal) {
                maxVal = val;
                maxProd = { producto: prodName, proveedor: provName, porcentaje: val };
            }
        });

        const elemMax = document.getElementById("kpiMaxAumento");
        const elemMaxDetalle = document.getElementById("kpiMaxAumentoDetalle");

        if (elemMax && elemMaxDetalle) {
            if (maxProd && maxVal > 0) {
                elemMax.innerText = `+${maxVal.toFixed(1)}%`;
                elemMaxDetalle.innerText = `${maxProd.producto} (${maxProd.proveedor})`;
            } else {
                elemMax.innerText = "0%";
                elemMaxDetalle.innerText = "Sin subas registradas";
            }
        }
    },

    crearGraficoEvolucion() {
        const canvas = document.getElementById("chartEvolucionPrecios");
        if (!canvas) return;

        const dataCocina = this.mesesDisponibles.map(m => this.promediosTotales.cocina ? this.limpiarPorcentaje(this.promediosTotales.cocina[m]) : 0);
        const dataSalon = this.mesesDisponibles.map(m => this.promediosTotales.salon ? this.limpiarPorcentaje(this.promediosTotales.salon[m]) : 0);
        const dataGeneral = this.mesesDisponibles.map(m => this.promediosTotales.general ? this.limpiarPorcentaje(this.promediosTotales.general[m]) : 0);

        if (this.instanciasCharts["evolucion"]) {
            this.instanciasCharts["evolucion"].destroy();
        }

        this.instanciasCharts["evolucion"] = new Chart(canvas, {
            type: "line",
            data: {
                labels: this.mesesDisponibles,
                datasets: [
                    { label: "Cocina", data: dataCocina, borderColor: "#ef4444", backgroundColor: "rgba(239, 68, 68, 0.1)", tension: 0.3, fill: true },
                    { label: "Salón", data: dataSalon, borderColor: "#38bdf8", backgroundColor: "rgba(56, 189, 248, 0.1)", tension: 0.3, fill: true },
                    { label: "General", data: dataGeneral, borderColor: "#f59e0b", borderDash: [5, 5], tension: 0.3, fill: false }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: "#f8fafc" } },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: ${ctx.raw.toFixed(1)}%`
                        }
                    }
                },
                scales: {
                    x: { ticks: { color: "#94a3b8" }, grid: { color: "#334155" } },
                    y: { ticks: { color: "#94a3b8", callback: v => v + "%" }, grid: { color: "#334155" }, beginAtZero: true }
                }
            }
        });
    },

    crearTopAumentos(mes) {
        const contenedorCocina = document.getElementById("topAumentosCocina");
        const contenedorSalon = document.getElementById("topAumentosSalon");

        if (!contenedorCocina || !contenedorSalon) return;

        let itemsCocina = [];
        let itemsSalon = [];

        this.datos.forEach(row => {
            const prod = row.Producto;
            const prov = (row.Proveedor || "").toUpperCase();
            if (!prod || prod.toLowerCase().includes("promedio")) return;

            const pct = this.limpiarPorcentaje(row[mes]);
            const item = { producto: prod, proveedor: row.Proveedor, porcentaje: pct };

            if (prov.includes("VINOTECA") || prov.includes("BODEGA") || prov.includes("SALON")) {
                itemsSalon.push(item);
            } else {
                itemsCocina.push(item);
            }
        });

        itemsCocina.sort((a, b) => b.porcentaje - a.porcentaje);
        itemsSalon.sort((a, b) => b.porcentaje - a.porcentaje);

        const renderLista = (lista) => {
            if (lista.length === 0 || lista[0].porcentaje <= 0) {
                return `<p style="color:#94a3b8; font-size:0.85rem; padding:8px 0;">Sin aumentos este mes 👍</p>`;
            }
            return lista.slice(0, 5).map((it, idx) => `
                <div class="fila-ranking-precio">
                    <span><strong>#${idx + 1}</strong> ${it.producto} <small style="color:#94a3b8;">(${it.proveedor})</small></span>
                    <span class="badge-aumento ${it.porcentaje > 10 ? 'badge-danger' : 'badge-warning'}">+${it.porcentaje.toFixed(1)}%</span>
                </div>
            `).join("");
        };

        contenedorCocina.innerHTML = renderLista(itemsCocina);
        contenedorSalon.innerHTML = renderLista(itemsSalon);
    },

    crearRankingProveedores(mes) {
        const div = document.getElementById("rankingProveedoresMes");
        if (!div) return;

        const provMap = {};

        this.datos.forEach(row => {
            const prov = row.Proveedor;
            const prod = row.Producto;
            if (!prov || !prod || prod.toLowerCase().includes("promedio")) return;

            const pct = this.limpiarPorcentaje(row[mes]);
            if (!provMap[prov]) provMap[prov] = { suma: 0, count: 0 };

            provMap[prov].suma += pct;
            provMap[prov].count += 1;
        });

        const ranking = Object.keys(provMap).map(p => ({
            proveedor: p,
            promedio: provMap[p].count > 0 ? (provMap[p].suma / provMap[p].count) : 0
        })).sort((a, b) => b.promedio - a.promedio);

        div.innerHTML = ranking.slice(0, 5).map(r => `
            <div class="fila-ranking-precio">
                <span>🏢 ${r.proveedor}</span>
                <span class="badge-aumento ${r.promedio > 5 ? 'badge-danger' : 'badge-success'}">${r.promedio > 0 ? '+' : ''}${r.promedio.toFixed(1)}%</span>
            </div>
        `).join("");
    },

    crearTabla(mes, filtroBusqueda = "") {
        const tabla = document.getElementById("tablaDetallePrecios");
        if (!tabla) return;

        let html = `
            <thead>
                <tr style="color:#94a3b8;">
                    <th>Proveedor</th>
                    <th>Producto</th>
                    <th>Variación en ${mes}</th>
                    <th>Estado</th>
                </tr>
            </thead>
            <tbody>
        `;

        this.datos.forEach(row => {
            const prov = row.Proveedor || "-";
            const prod = row.Producto || "-";

            if (prod.toLowerCase().includes("promedio")) return;

            if (filtroBusqueda && !prov.toLowerCase().includes(filtroBusqueda) && !prod.toLowerCase().includes(filtroBusqueda)) {
                return;
            }

            const pct = this.limpiarPorcentaje(row[mes]);
            let badgeClass = "badge-success";
            let estado = "Estable / Sin cambio";

            if (pct > 10) {
                badgeClass = "badge-danger";
                estado = "Aumento fuerte";
            } else if (pct > 0) {
                badgeClass = "badge-warning";
                estado = "Aumento moderado";
            } else if (pct < 0) {
                badgeClass = "badge-success";
                estado = "Baja de precio";
            }

            html += `
                <tr>
                    <td style="font-weight:600; color:#38bdf8;">${prov}</td>
                    <td>${prod}</td>
                    <td><span class="badge-aumento ${badgeClass}">${pct > 0 ? '+' : ''}${pct.toFixed(1)}%</span></td>
                    <td style="color:#94a3b8;">${estado}</td>
                </tr>
            `;
        });

        html += `</tbody>`;
        tabla.innerHTML = html;
    }
};

document.addEventListener("DOMContentLoaded", () => {
    ModuloPrecios.iniciar();
});

// Exponer el módulo globalmente para la navegación.
window.ModuloPrecios = ModuloPrecios;
