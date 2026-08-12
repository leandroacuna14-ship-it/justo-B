// Variable global para controlar las instancias de Chart.js
if (!window.graficosMozos) {
    window.graficosMozos = {};
}

const ModuloMozos = {
    datos: [],
    instanciasCharts: {},

    async iniciar() {
    if (!datosDashboard) {
        if (typeof cargarDatos === "function") {
            await cargarDatos();
        }
    }

    this.datos = (datosDashboard && datosDashboard.mozos)
        ? datosDashboard.mozos
        : [];

    if (this.datos.length === 0) {
        console.warn("⚠️ No se encontraron datos en datosDashboard.mozos");
        return;
    }

    this.cargarFiltros(this.datos);
    this.actualizar();
},

    // AUXILIAR: Convierte texto con $, puntos y comas a número limpio
    limpiarNumero(valor) {
        if (valor === null || valor === undefined || valor === "") return 0;
        if (typeof valor === "number") return valor;
        
        let s = valor.toString().trim();
        s = s.replace(/\$/g, "").replace(/\s+/g, "").replace(/\./g, "").replace(",", ".");
        s = s.replace("%", "");
        
        const num = parseFloat(s);
        return isNaN(num) ? 0 : num;
    },

    // EXTRAE VALORES SEGÚN LOS NOMBRES EXACTOS DE TU HOJA DE CÁLCULO
    obtenerValoresFila(x) {
        if (!x) return { venta: 0, cubiertos: 0, meta: 0, cump: 0 };

        const venta = this.limpiarNumero(x["Venta total"] || x.Venta || x.Total || 0);
        const cubiertos = this.limpiarNumero(x.Cubiertos || x.cubiertos || 0);
        const meta = this.limpiarNumero(x["Promedio Ideal"] || x.Meta || 0);
        const cump = this.limpiarNumero(x["Cumplimiento (%)"] || x.Cumplimiento || 0);

        return { venta, cubiertos, meta, cump };
    },

    cargarFiltros(datos) {
        const selectFecha = document.getElementById("fechaMozos");
        const selectMozo = document.getElementById("mozoSeleccionado");
        
        if (!selectFecha || !selectMozo) return;

        selectFecha.innerHTML = `<option value="TODOS">Todos los períodos</option>`;
        selectMozo.innerHTML = `<option value="TODOS">Todos los mozos</option>`;

        const ordenMeses = { "enero":1, "febrero":2, "marzo":3, "abril":4, "mayo":5, "junio":6, "julio":7, "agosto":8, "septiembre":9, "octubre":10, "noviembre":11, "diciembre":12 };

        const fechasUnicas = [...new Set(datos.map(x => `${x.Mes} ${x.Año}`))].filter(x => x && !x.includes('undefined'));
        
        fechasUnicas.sort((a, b) => {
            const partesA = a.toLowerCase().split(" ");
            const partesB = b.toLowerCase().split(" ");
            if (partesA[1] !== partesB[1]) return Number(partesA[1]) - Number(partesB[1]);
            return (ordenMeses[partesA[0]] || 0) - (ordenMeses[partesB[0]] || 0);
        });

        fechasUnicas.forEach(f => selectFecha.innerHTML += `<option value="${f}">${f}</option>`);

        const mozos = [...new Set(datos.map(x => x.Mozo))].filter(Boolean).sort();
        mozos.forEach(m => selectMozo.innerHTML += `<option value="${m}">${m}</option>`);

        selectFecha.onchange = () => this.actualizar();
        selectMozo.onchange = () => this.actualizar();

        const selectPeriodo = document.getElementById("periodoMozos");
        if (selectPeriodo) selectPeriodo.onchange = () => this.actualizar();
    },

    obtenerDatosFiltrados() {
        let datos = [...this.datos];

        const fecha = document.getElementById("fechaMozos")?.value || "TODOS";
        const mozo = document.getElementById("mozoSeleccionado")?.value || "TODOS";

        if (fecha !== "TODOS") {
            datos = datos.filter(x => `${x.Mes} ${x.Año}`.trim().toLowerCase() === fecha.trim().toLowerCase());
        }

        if (mozo !== "TODOS") {
            datos = datos.filter(x => x.Mozo === mozo);
        }

        return datos;
    },

    actualizar() {
        const datos = this.obtenerDatosFiltrados();

        this.crearKPIsEspeciales(datos);
        this.crearRankings(datos);
        this.actualizarImpactoFinanciero(datos);
        this.crearGraficoPromedios(datos);
        this.crearGraficoDias(datos);
        this.crearTabla(datos);
    },

    crearRankings(datos) {
        const resumen = {};

        datos.forEach(fila => {
            const { venta, cubiertos } = this.obtenerValoresFila(fila);
            if (!fila.Mozo) return;

            if (!resumen[fila.Mozo]) {
                resumen[fila.Mozo] = { venta: 0, cubiertos: 0 };
            }

            resumen[fila.Mozo].venta += venta;
            resumen[fila.Mozo].cubiertos += cubiertos;
        });

        const rankingVentas = Object.entries(resumen).sort((a, b) => b[1].venta - a[1].venta);
        const rankingCubiertos = Object.entries(resumen).sort((a, b) => b[1].cubiertos - a[1].cubiertos);
        const rankingTicket = Object.entries(resumen).map(([nombre, valores]) => ({
            nombre,
            ticket: valores.cubiertos > 0 ? valores.venta / valores.cubiertos : 0
        })).sort((a, b) => b.ticket - a.ticket);

        this.dibujarRanking("rankingVentas", rankingVentas, "venta", "$");
        this.dibujarRanking("rankingCubiertos", rankingCubiertos, "cubiertos", "", " cubiertos");
        this.dibujarRankingTicket(rankingTicket);
    },

    dibujarRanking(id, ranking, campo, prefijo = "", sufijo = "") {
        const div = document.getElementById(id);
        if (!div) return;

        const medallas = ["🥇", "🥈", "🥉"];

        div.innerHTML = ranking
            .slice(0, 5)
            .map((item, index) => {
                const nombre = item[0];
                const datos = item[1];
                const valor = datos[campo];

                return `
                    <div class="fila-ranking">
                        <span>${medallas[index] || "🏅"} ${nombre}</span>
                        <strong>
                            ${prefijo}${Math.round(valor).toLocaleString("es-AR")}${sufijo}
                        </strong>
                    </div>
                `;
            }).join("");
    },

    dibujarRankingTicket(ranking) {
        const div = document.getElementById("rankingTicket");
        if (!div) return;

        const medallas = ["🥇", "🥈", "🥉"];

        div.innerHTML = ranking
            .slice(0, 5)
            .map((item, index) => {
                return `
                    <div class="fila-ranking">
                        <span>${medallas[index] || "🏅"} ${item.nombre}</span>
                        <strong>
                            $${Math.round(item.ticket).toLocaleString("es-AR")}
                        </strong>
                    </div>
                `;
            }).join("");
    },

    crearKPIsEspeciales(datos) {
        const contenedor = document.getElementById("kpisMozos");
        if (!contenedor) return;

        const filasActivas = datos.filter(x => {
            const { venta, cubiertos } = this.obtenerValoresFila(x);
            return venta > 0 || cubiertos > 0;
        });

        if (filasActivas.length === 0) {
            contenedor.innerHTML = `<p style="color:#94a3b8; padding:10px;">Sin datos registrados para el filtro seleccionado.</p>`;
            return;
        }

        const mozosStats = {};

        filasActivas.forEach(x => {
            const mozo = x.Mozo;
            if (!mozo) return;

            const { venta, cubiertos, meta, cump } = this.obtenerValoresFila(x);

            if (!mozosStats[mozo]) {
                mozosStats[mozo] = { ventaTotal: 0, cubiertosTotal: 0, metasCumplidas: 0, totalOps: 0 };
            }

            mozosStats[mozo].ventaTotal += venta;
            mozosStats[mozo].cubiertosTotal += cubiertos;
            mozosStats[mozo].totalOps += 1;

            if (cump >= 100 || (x.Cumplio && String(x.Cumplio).toUpperCase() === "SI")) {
                mozosStats[mozo].metasCumplidas += 1;
            }
        });

        const listaMozos = Object.keys(mozosStats).map(m => {
            const st = mozosStats[m];
            const tProm = st.cubiertosTotal > 0 ? (st.ventaTotal / st.cubiertosTotal) : 0;
            return {
                mozo: m,
                venta: st.ventaTotal,
                cubiertos: st.cubiertosTotal,
                ticketPromedio: tProm,
                metasSuperadas: st.metasCumplidas,
                ops: st.totalOps
            };
        });

        if (listaMozos.length === 0) return;

        const topTicket = [...listaMozos].sort((a, b) => b.ticketPromedio - a.ticketPromedio)[0];
        const topCubiertos = [...listaMozos].sort((a, b) => b.cubiertos - a.cubiertos)[0];
        const totalMetasGlobales = listaMozos.reduce((a, b) => a + b.metasSuperadas, 0);
        const efectividadGlobal = filasActivas.length > 0 ? ((totalMetasGlobales / filasActivas.length) * 100).toFixed(1) : 0;

        const maxV = Math.max(...listaMozos.map(l => l.venta)) || 1;
        const maxC = Math.max(...listaMozos.map(l => l.cubiertos)) || 1;
        const maxTP = Math.max(...listaMozos.map(l => l.ticketPromedio)) || 1;

        listaMozos.forEach(l => {
            l.score = ((l.venta / maxV) * 0.4) + ((l.cubiertos / maxC) * 0.3) + ((l.ticketPromedio / maxTP) * 0.3);
        });

        const mejorMozoScore = [...listaMozos].sort((a, b) => b.score - a.score)[0];

        contenedor.innerHTML = `
            <div style="background:#1e293b; padding:16px; border-radius:10px; border:1px solid #334155; flex:1;">
                <span style="color:#94a3b8; font-size:0.8rem;">🥇 Top Ticket Promedio</span>
                <h3 style="color:#38bdf8; font-size:1.2rem; margin-top:4px;">${topTicket ? topTicket.mozo : '-'}</h3>
                <span style="color:#4ade80; font-size:0.9rem; font-weight:bold;">$${topTicket ? Math.round(topTicket.ticketPromedio).toLocaleString("es-AR") : 0}</span>
            </div>

            <div style="background:#1e293b; padding:16px; border-radius:10px; border:1px solid #334155; flex:1;">
                <span style="color:#94a3b8; font-size:0.8rem;">🍽️ Más Cubiertos</span>
                <h3 style="color:#f8fafc; font-size:1.2rem; margin-top:4px;">${topCubiertos ? topCubiertos.mozo : '-'}</h3>
                <span style="color:#38bdf8; font-size:0.9rem; font-weight:bold;">${topCubiertos ? topCubiertos.cubiertos : 0} cubiertos</span>
            </div>

            <div style="background:#1e293b; padding:16px; border-radius:10px; border:1px solid #334155; flex:1;">
                <span style="color:#94a3b8; font-size:0.8rem;">🎯 Efectividad General</span>
                <h3 style="color:#a78bfa; font-size:1.2rem; margin-top:4px;">${efectividadGlobal}%</h3>
                <span style="color:#94a3b8; font-size:0.8rem;">${totalMetasGlobales} veces se superó la meta</span>
            </div>

            <div style="background:#1e293b; padding:16px; border-radius:10px; border:1px solid #38bdf8; flex:1.2; background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);">
                <span style="color:#f59e0b; font-size:0.8rem; font-weight:bold;">⭐ MEJOR MOZO (SCORING)</span>
                <h3 style="color:#f8fafc; font-size:1.3rem; margin-top:4px;">${mejorMozoScore ? mejorMozoScore.mozo : '-'}</h3>
                <span style="color:#f59e0b; font-size:0.8rem;">Puntaje: <strong>${mejorMozoScore ? (mejorMozoScore.score * 100).toFixed(0) : 0} pts</strong></span>
            </div>
        `;
        contenedor.style.display = "flex";
        contenedor.style.gap = "12px";
    },

    actualizarImpactoFinanciero(datos) {
        const cont = document.getElementById("impactoFinanciero");
        if (!cont) return;

        let perdida = 0;
        let ganancia = 0;
        let positivas = 0;
        let negativas = 0;
        let impactoMozos = {};

        datos.forEach(x => {
            const { venta, cubiertos, meta } = this.obtenerValoresFila(x);
            if (!cubiertos) return;

            const objetivo = meta * cubiertos;
            const diferencia = venta - objetivo;

            if (diferencia >= 0) {
                ganancia += diferencia;
                positivas++;
            } else {
                perdida += diferencia;
                negativas++;
            }

            if (!impactoMozos[x.Mozo]) {
                impactoMozos[x.Mozo] = 0;
            }
            impactoMozos[x.Mozo] += diferencia;
        });

        let mejorMozo = "-";
        let peorMozo = "-";
        let mejorValor = -Infinity;
        let peorValor = Infinity;

        Object.entries(impactoMozos).forEach(([mozo, valor]) => {
            if (valor > mejorValor) {
                mejorValor = valor;
                mejorMozo = mozo;
            }
            if (valor < peorValor) {
                peorValor = valor;
                peorMozo = mozo;
            }
        });

        if (mejorValor === -Infinity) mejorValor = 0;
        if (peorValor === Infinity) peorValor = 0;

        const balance = ganancia + perdida;

        cont.innerHTML = `
            <div class="impacto-linea">
                <span>📈 Ganancia sobre Meta</span>
                <strong style="color:#22c55e;">+$${Math.round(ganancia).toLocaleString("es-AR")}</strong>
            </div>
            <div class="impacto-linea">
                <span>📉 Pérdida bajo Meta</span>
                <strong style="color:#ef4444;">-$${Math.abs(Math.round(perdida)).toLocaleString("es-AR")}</strong>
            </div>
            <hr>
            <div class="impacto-linea">
                <span>🏆 Mejor aporte</span>
                <strong>${mejorMozo}<br><span style="color:#22c55e">+$${Math.round(mejorValor).toLocaleString("es-AR")}</span></strong>
            </div>
            <div class="impacto-linea">
                <span>⚠ Mayor oportunidad</span>
                <strong>${peorMozo}<br><span style="color:#ef4444">-$${Math.abs(Math.round(peorValor)).toLocaleString("es-AR")}</span></strong>
            </div>
            <hr>
            <div class="impacto-linea">
                <span>✅ Meta superada</span>
                <strong>${positivas} veces</strong>
            </div>
            <div class="impacto-linea">
                <span>❌ Meta no alcanzada</span>
                <strong>${negativas} veces</strong>
            </div>
            <hr>
            <div class="impacto-linea">
                <span>📊 Balance Neto</span>
                <strong style="color:${balance >= 0 ? '#22c55e' : '#ef4444'};">
                    ${balance >= 0 ? '+' : '-'}$${Math.abs(Math.round(balance)).toLocaleString("es-AR")}
                </strong>
            </div>
        `;
    },

    crearGraficoPromedios(datos) {
        const canvas = document.getElementById("chartPromediosMozos");
        if (!canvas) return;

        const mozosMap = {};
        datos.forEach(x => {
            if (!x.Mozo) return;
            const { venta, cubiertos, meta } = this.obtenerValoresFila(x);

            if (venta > 0 || cubiertos > 0) {
                if (!mozosMap[x.Mozo]) {
                    mozosMap[x.Mozo] = {
                        ventaReal: 0,
                        metaIdeal: 0,
                        cubiertos: 0,
                        count: 0,
                        diferencia: 0,
                        cumplidas: 0
                    };
                }
                mozosMap[x.Mozo].diferencia += (venta - (meta * cubiertos));
                if (venta >= (meta * cubiertos)) {
                    mozosMap[x.Mozo].cumplidas++;
                }

                mozosMap[x.Mozo].ventaReal += venta;
                mozosMap[x.Mozo].metaIdeal += meta;
                mozosMap[x.Mozo].cubiertos += cubiertos;
                mozosMap[x.Mozo].count += 1;
            }
        });

        const labels = Object.keys(mozosMap);
        const ticketReal = labels.map(m => mozosMap[m].cubiertos > 0 ? Math.round(mozosMap[m].ventaReal / mozosMap[m].cubiertos) : 0);
        const ticketIdeal = labels.map(m => mozosMap[m].count > 0 ? Math.round(mozosMap[m].metaIdeal / mozosMap[m].count) : 0);
        
        const mejorTicket = labels.length ? Math.max(...ticketReal) : 0;
        const peorTicket = labels.length ? Math.min(...ticketReal) : 0;

        const coloresTicket = ticketReal.map(valor => {
            if (valor === mejorTicket && valor > 0) return "#22c55e"; // Verde
            if (valor === peorTicket && valor > 0) return "#ef4444";  // Rojo
            return "#3b82f6";                                        // Azul
        });

        if (this.instanciasCharts["promedios"]) {
            this.instanciasCharts["promedios"].destroy();
        }

        this.instanciasCharts["promedios"] = new Chart(canvas, {
            type: "bar",
            data: {
                labels: labels,
                datasets: [
                    { label: "Ticket Real", data: ticketReal, backgroundColor: coloresTicket, borderRadius: 8, borderWidth: 2, borderColor: "#0f172a" },
                    { label: "Ticket Ideal (Meta)", data: ticketIdeal, backgroundColor: "#34d399", borderRadius: 6 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { labels: { color: "#f8fafc" } },
                    tooltip: {
                        backgroundColor: "#111827",
                        titleColor: "#ffffff",
                        bodyColor: "#e5e7eb",
                        padding: 16,
                        callbacks: {
                            label: (context) => {
                                const nombre = context.label;
                                const info = mozosMap[nombre];
                                const ticket = ticketReal[context.dataIndex];
                                const meta = ticketIdeal[context.dataIndex];
                                const diferencia = ticket - meta;
                                const impacto = diferencia * info.cubiertos;

                                return [
                                    `💰 Ticket: $${ticket.toLocaleString("es-AR")}`,
                                    `🎯 Meta: $${meta.toLocaleString("es-AR")}`,
                                    `📉 Diferencia: $${diferencia.toLocaleString("es-AR")}`,
                                    `${impacto >= 0 ? "📈 Ganancia" : "💸 Pérdida"}: $${impacto.toLocaleString("es-AR")}`,
                                    `🍽 Cubiertos: ${info.cubiertos}`,
                                    `📅 Jornadas: ${info.count}`
                                ];
                            }
                        }
                    }
                },
                scales: {
                    x: { ticks: { color: "#94a3b8" }, grid: { color: "#334155" } },
                    y: { ticks: { color: "#94a3b8" }, grid: { color: "#334155" }, beginAtZero: true }
                }
            }
        });
    },

   crearGraficoDias(datos) {

    const canvas = document.getElementById("chartDiasPromos");
    if (!canvas) return;

    // ==========================================
    // DÍAS QUE REALMENTE SE TRABAJAN
    // ==========================================

    const diasSemana = [
        "martes",
        "miércoles",
        "jueves",
        "viernes",
        "sábado",
        "domingo"
    ];

    // ==========================================
    // 1. AGRUPAR PRIMERO POR FECHA REAL
    //
    // IMPORTANTE:
    // Mariana + Carolina + Pedro del mismo día
    // = 1 sola jornada
    // ==========================================

    const jornadasPorFecha = {};

    datos.forEach(fila => {

        if (!fila.Fecha || !fila.Dia) return;

        const fecha = String(fila.Fecha).substring(0, 10);

        const dia = String(fila.Dia)
            .trim()
            .toLowerCase();

        if (!diasSemana.includes(dia)) return;

        if (!jornadasPorFecha[fecha]) {

            jornadasPorFecha[fecha] = {
                dia: dia,
                ventaTotal: 0,
                cubiertos: 0,
                ideales: []
            };
        }

        const venta = Number(fila["Venta total"]) || 0;
        const cubiertos = Number(fila.Cubiertos) || 0;
        const ideal = Number(fila["Promedio Ideal"]) || 0;

        jornadasPorFecha[fecha].ventaTotal += venta;
        jornadasPorFecha[fecha].cubiertos += cubiertos;

        if (ideal > 0) {
            jornadasPorFecha[fecha].ideales.push(ideal);
        }
    });

    // ==========================================
    // 2. CREAR RESUMEN MARTES → DOMINGO
    // ==========================================

    const resumen = {};

    diasSemana.forEach(dia => {

        resumen[dia] = {
            cumplidas: 0,
            total: 0
        };
    });

    // ==========================================
    // 3. EVALUAR CADA FECHA COMO UNA SOLA JORNADA
    // ==========================================

    Object.values(jornadasPorFecha).forEach(jornada => {

        if (!jornada.cubiertos) return;

        const ticketReal =
            jornada.ventaTotal / jornada.cubiertos;

        // Si el ideal es igual para todos los mozos,
        // el promedio da exactamente el mismo objetivo.
        const promedioIdeal =
            jornada.ideales.length
                ? jornada.ideales.reduce((a, b) => a + b, 0)
                    / jornada.ideales.length
                : 0;

        if (!promedioIdeal) return;

        resumen[jornada.dia].total++;

        if (ticketReal >= promedioIdeal) {
            resumen[jornada.dia].cumplidas++;
        }
    });

    // ==========================================
    // 4. CALCULAR PORCENTAJES
    // ==========================================

    const labels = [];
    const valores = [];
    const info = [];

    diasSemana.forEach(dia => {

        const total = resumen[dia].total;
        const cumplidas = resumen[dia].cumplidas;

        const porcentaje = total
            ? (cumplidas / total) * 100
            : 0;

        labels.push(
            dia.charAt(0).toUpperCase() + dia.slice(1, 3)
        );

        valores.push(
            Number(porcentaje.toFixed(1))
        );

        info.push({
            jornadas: total,
            cumplidas: cumplidas,
            noCumplidas: total - cumplidas
        });
    });

    // ==========================================
    // 5. BUSCAR MEJOR Y PEOR DÍA
    // IGNORANDO DÍAS SIN DATOS
    // ==========================================

    const indicesConDatos = info
        .map((item, index) =>
            item.jornadas > 0 ? index : -1
        )
        .filter(index => index !== -1);

    let mejorIndex = -1;
    let peorIndex = -1;

    if (indicesConDatos.length > 0) {

        mejorIndex = indicesConDatos.reduce(
            (mejor, actual) =>
                valores[actual] > valores[mejor]
                    ? actual
                    : mejor
        );

        if (indicesConDatos.length > 1) {

            peorIndex = indicesConDatos.reduce(
                (peor, actual) =>
                    valores[actual] < valores[peor]
                        ? actual
                        : peor
            );
        }
    }

    // ==========================================
    // 6. COLORES
    // ==========================================

    const colores = valores.map((valor, index) => {

        if (index === mejorIndex) {
            return "#22c55e";
        }

        if (index === peorIndex) {
            return "#ef4444";
        }

        return "#64748b";
    });

    // ==========================================
    // 7. DESTRUIR GRÁFICO ANTERIOR
    // ==========================================

    if (this.instanciasCharts["dias"]) {
        this.instanciasCharts["dias"].destroy();
    }

    const pluginsLista =
        typeof ChartDataLabels !== "undefined"
            ? [ChartDataLabels]
            : [];

    // ==========================================
    // 8. CREAR GRÁFICO
    // ==========================================

    this.instanciasCharts["dias"] = new Chart(canvas, {

        type: "bar",

        data: {

            labels: labels,

            datasets: [{
                data: valores,

                backgroundColor: colores,

                borderRadius: 10,

                borderSkipped: false,

                barPercentage: 0.65,

                categoryPercentage: 0.75
            }]
        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            layout: {
                padding: {
                    top: 35,
                    left: 10,
                    right: 10
                }
            },

            plugins: {

                legend: {
                    display: false
                },

                // ==================================
                // NÚMEROS GRANDES SOBRE LAS BARRAS
                // ==================================

                datalabels: {

                    display: true,

                    color: "#ffffff",

                    anchor: "end",

                    align: "end",

                    offset: 4,

                    font: {
                        size: 15,
                        weight: "bold"
                    },

                    formatter: value => `${value}%`
                },

                tooltip: {

                    callbacks: {

                        title: (items) => {

                            if (!items.length) return "";

                            const i = items[0].dataIndex;

                            let titulo = labels[i];

                            if (i === mejorIndex) {
                                titulo += " 🏆";
                            }

                            if (i === peorIndex) {
                                titulo += " ⚠️";
                            }

                            return titulo;
                        },

                        label: (ctx) => {

                            const i = ctx.dataIndex;

                            return [
                                `📊 Cumplimiento: ${valores[i]}%`,
                                `✅ Jornadas cumplidas: ${info[i].cumplidas}`,
                                `❌ Jornadas no cumplidas: ${info[i].noCumplidas}`,
                                `📅 Jornadas reales: ${info[i].jornadas}`
                            ];
                        }
                    }
                }
            },

            scales: {

                y: {

                    beginAtZero: true,

                    max: 100,

                    ticks: {

                        stepSize: 10,

                        callback: value => `${value}%`
                    }
                }
            }
        },

        plugins: pluginsLista
    });

    // ==========================================
    // 9. TARJETAS MEJOR / PEOR DÍA
    // ==========================================

    const div =
        document.getElementById("resumenDiasMozos");

    if (div) {

        const mejorTexto =
            mejorIndex >= 0
                ? diasSemana[mejorIndex]
                : "-";

        const peorTexto =
            peorIndex >= 0
                ? diasSemana[peorIndex]
                : "-";

        const mejorValor =
            mejorIndex >= 0
                ? valores[mejorIndex]
                : 0;

        const peorValor =
            peorIndex >= 0
                ? valores[peorIndex]
                : 0;

        div.innerHTML = `

            <div class="resumen-dia-card mejor-dia">

                <span class="resumen-dia-icono">
                    🏆
                </span>

                <div>

                    <small>
                        Mejor día
                    </small>

                    <strong>
                        ${mejorTexto}
                    </strong>

                    <span>
                        ${mejorValor}%
                    </span>

                </div>

            </div>


            <div class="resumen-dia-card peor-dia">

                <span class="resumen-dia-icono">
                    ⚠️
                </span>

                <div>

                    <small>
                        Día a mejorar
                    </small>

                    <strong>
                        ${peorTexto}
                    </strong>

                    <span>
                        ${peorValor}%
                    </span>

                </div>

            </div>
        `;
    }

},
    crearTabla(datos) {
        const tabla = document.getElementById("tablaMozos");
        if (!tabla) return;

        let html = `
            <thead>
                <tr style="color:#94a3b8; text-align:left; border-bottom:1px solid #334155;">
                    <th style="padding:10px;">Mozo</th>
                    <th style="padding:10px;">Venta Real</th>
                    <th style="padding:10px;">Cubiertos</th>
                    <th style="padding:10px;">Ticket Prom.</th>
                    <th style="padding:10px;">Cumplimiento</th>
                </tr>
            </thead>
            <tbody>
        `;

        datos.filter(x => {
            const { venta, cubiertos } = this.obtenerValoresFila(x);
            return venta > 0 || cubiertos > 0;
        }).forEach(x => {
            const { venta, cubiertos, cump } = this.obtenerValoresFila(x);
            const tProm = cubiertos > 0 ? Math.round(venta / cubiertos) : 0;

            html += `
                <tr style="border-bottom:1px solid #1e293b; color:#f8fafc;">
                    <td style="padding:10px; font-weight:600;">${x.Mozo || "-"}</td>
                    <td style="padding:10px; color:#38bdf8;">$${Math.round(venta).toLocaleString("es-AR")}</td>
                    <td style="padding:10px;">${cubiertos}</td>
                    <td style="padding:10px; color:#4ade80;">$${tProm.toLocaleString("es-AR")}</td>
                    <td style="padding:10px;"><span style="background:#334155; padding:3px 8px; border-radius:4px; font-size:0.85rem;">${cump ? cump.toFixed(1) : 0}%</span></td>
                </tr>
            `;
        });

        html += `</tbody>`;
        tabla.innerHTML = html;
    }
};
window.ModuloMozos = ModuloMozos;

