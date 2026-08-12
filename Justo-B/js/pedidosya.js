// ===============================
// MÓDULO PEDIDOS YA (PYA) - OPTIMIZADO
// ===============================

const ModuloPedidosYa = {
    datosGral: [],
    datosDia: [],
    datosMasVendido: [],
    graficos: {},

    iniciar() {
        if (!window.datosDashboard) return;

        // Limpiamos los objetos para eliminar espacios extra en las llaves (ej: "Total Pedidos ")
        this.datosGral = (window.datosDashboard.pya || []).map(r => this.sanearObjeto(r));
        this.datosDia = (window.datosDashboard.pyaDia || []).map(r => this.sanearObjeto(r));
        this.datosMasVendido = (window.datosDashboard.pyaMasVendido || []).map(r => this.sanearObjeto(r));

        this.poblarSelectorMeses();
        this.renderizarTodo();
        this.escucharEventos();
    },

    // Quita espacios de los nombres de columnas y formatea las fechas ISO
    sanearObjeto(obj) {
        let limpio = {};
        for (let key in obj) {
            let keyLimpia = key.trim();
            let valor = obj[key];

            // Convertir fechas ISO "2025-12-01T03:00:00.000Z" a "2025-12" o Formato Amigable
            if (keyLimpia === "Pya" && typeof valor === "string" && valor.includes("T")) {
                const d = new Date(valor);
                valor = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            }

            limpio[keyLimpia] = valor;
        }
        return limpio;
    },

    limpiarNumero(valor) {
        if (valor === null || valor === undefined || valor === "") return 0;
        if (typeof valor === "number") return valor;
        valor = valor.toString().replace("%", "").replace(",", ".").trim();
        return parseFloat(valor) || 0;
    },

    poblarSelectorMeses() {
        const selector = document.getElementById("selectMesPya");
        if (!selector) return;

        selector.innerHTML = "";
        this.datosGral.forEach(row => {
            const mes = row["Pya"];
            if (mes) {
                const opt = document.createElement("option");
                opt.value = mes;
                opt.textContent = mes;
                selector.appendChild(opt);
            }
        });

        if (selector.options.length > 0) {
            selector.selectedIndex = selector.options.length - 1;
        }
    },

    escucharEventos() {
        const selector = document.getElementById("selectMesPya");
        if (selector) {
            selector.addEventListener("change", () => this.renderizarTodo());
        }
    },

    renderizarTodo() {
        const mesSeleccionado = document.getElementById("selectMesPya")?.value;
        const registroMes = this.datosGral.find(r => r["Pya"] === mesSeleccionado) || {};

        // KPIs
        this.renderizarKPIs(registroMes);

        // Gráficos filtrados por mes
        this.renderGraficoPedidosPorDia(mesSeleccionado);
        this.renderGraficoDemoras(registroMes);
        this.renderRankingsMasVendidos(mesSeleccionado);

        // Gráficos globales
        this.renderGraficoEvolucionPedidos();
        this.renderGraficoEvolucionTiempoPrep();
        this.renderGraficoTiempoNoDisponible();
        this.renderGraficoPorcentajeEntrega();
        this.renderGraficoReclamos();
    },

    formatearMinutos(minutos) {
        minutos = this.limpiarNumero(minutos);
        const hs = Math.floor(minutos / 60);
        const mins = Math.round(minutos % 60);
        if (hs === 0) return `${mins} min`;
        if (mins === 0) return `${hs} h`;
        return `${hs}h ${mins}m`;
    },

    renderizarKPIs(data) {
        const totalPedidos = this.limpiarNumero(data["Total Pedidos"]);
        const ticketProm = this.limpiarNumero(data["Ticket Promedio"]);
        const tiempoPrep = this.limpiarNumero(data["tiempo promedio de preparacion"]);
        const reclamos = this.limpiarNumero(data["pedidos con reclamos"]);

        if(document.getElementById("kpiPyaTotalPedidos")) 
            document.getElementById("kpiPyaTotalPedidos").textContent = totalPedidos;
            
        if(document.getElementById("kpiPyaTicketProm")) 
            document.getElementById("kpiPyaTicketProm").textContent = `$ ${ticketProm.toLocaleString('es-AR', {minimumFractionDigits: 2})}`;
            
        if(document.getElementById("kpiPyaTiempoPrep")) 
            document.getElementById("kpiPyaTiempoPrep").textContent = `${tiempoPrep} min`;
            
        if(document.getElementById("kpiPyaReclamos")) 
            document.getElementById("kpiPyaReclamos").textContent = reclamos;
    },

    // --- GRÁFICOS ---
    renderGraficoEvolucionPedidos() {
        const ctx = document.getElementById("chartPyaEvolucionPedidos")?.getContext("2d");
        if (!ctx) return;

        const labels = this.datosGral.map(r => r["Pya"]);
        const valores = this.datosGral.map(r => this.limpiarNumero(r["Total Pedidos"]));

        const maxVal = Math.max(...valores);
        const minVal = Math.min(...valores);

        const pointColors = valores.map(v => v === maxVal ? "#10B981" : (v === minVal ? "#EF4444" : "#3B82F6"));
        const pointRadius = valores.map(v => (v === maxVal || v === minVal) ? 8 : 4);

        this.crearOReemplazarChart("evolucionPedidos", ctx, {
            type: "line",
            data: {
                labels: labels,
                datasets: [{
                    label: "Total Pedidos",
                    data: valores,
                    borderColor: "#3B82F6",
                    backgroundColor: "rgba(59, 130, 246, 0.1)",
                    fill: true,
                    tension: 0.3,
                    pointBackgroundColor: pointColors,
                    pointRadius: pointRadius
                }]
            },
            options: this.getOpcionesBase()
        });
    },

  sanearObjeto(obj) {
        let limpio = {};
        for (let key in obj) {
            let keyLimpia = key.trim();
            let valor = obj[key];

            // Si la clave es una fecha de JS (ej: "Sun Jun 01 2025..." o "2025-06-01T...")
            const fechaIntentada = new Date(keyLimpia);
            if (!isNaN(fechaIntentada.getTime()) && keyLimpia.length > 7) {
                const anio = fechaIntentada.getFullYear();
                const mes = String(fechaIntentada.getMonth() + 1).padStart(2, '0');
                keyLimpia = `${anio}-${mes}`;
            }

            limpio[keyLimpia] = valor;
        }
        return limpio;
    },

   renderGraficoPedidosPorDia(mes) {
        const ctx = document.getElementById("chartPyaPedidosDia")?.getContext("2d");
        if (!ctx) return;

        const dias = ["Martes", "Miercoles", "Jueves", "Viernes", "Sabado", "Domingo"];

        const valores = dias.map(dia => {
            // Encontramos la fila del día de la semana
            const fila = this.datosDia.find(r => {
                const nombreDia = String(r["PYa"] || r["Pya"] || r["Día"] || r["Dia"] || "").trim().toLowerCase();
                return nombreDia.includes(dia.toLowerCase().replace("é", "e"));
            });

            if (!fila) return 0;

            // Buscamos la clave recorriendo las propiedades y transformando las fechas de Google Sheets al vuelo
            let claveEncontrada = Object.keys(fila).find(k => {
                if (k === "PYa" || k === "Pya" || k === "Día" || k === "Dia") return false;

                // Intentamos parsear la clave como fecha de JavaScript
                const d = new Date(k);
                if (!isNaN(d.getTime())) {
                    const anio = d.getFullYear();
                    const m = String(d.getMonth() + 1).padStart(2, '0');
                    const formatoKey = `${anio}-${m}`;
                    return formatoKey === mes;
                }
                
                return k.includes(mes);
            });

            return claveEncontrada ? this.limpiarNumero(fila[claveEncontrada]) : 0;
        });

        this.crearOReemplazarChart("pedidosDia", ctx, {
            type: "bar",
            data: {
                labels: ["Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"],
                datasets: [{
                    label: `Pedidos (${mes})`,
                    data: valores,
                    backgroundColor: "#6366F1",
                    borderRadius: 6
                }]
            },
            options: this.getOpcionesBase()
        });
    },
    renderGraficoDemoras(data) {
        const ctx = document.getElementById("chartPyaDemoras")?.getContext("2d");
        if (!ctx) return;

        const menos5 = this.limpiarNumero(data["Demoras menos 5 de minutos"]);
        const entre5y10 = this.limpiarNumero(data["Demoras de 5-10 min"]);
        const mas10 = this.limpiarNumero(data["Demoras mas de 10 min"]);

        this.crearOReemplazarChart("demoras", ctx, {
            type: "doughnut",
            data: {
                labels: ["< 5 min", "5 - 10 min", "> 10 min"],
                datasets: [{
                    data: [menos5, entre5y10, mas10],
                    backgroundColor: ["#10B981", "#F59E0B", "#EF4444"]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: "bottom", labels: { color: "#FFF" } } }
            }
        });
    },

    renderRankingsMasVendidos(mes) {
        const contenedorTop = document.getElementById("listaPyaTopMas");
        const contenedorBottom = document.getElementById("listaPyaTopMenos");
        if (!contenedorTop || !contenedorBottom) return;

        let productos = this.datosMasVendido.map(r => ({
            nombre: r["Pya"],
            cantidad: this.limpiarNumero(r[mes])
        })).filter(p => p.nombre && p.cantidad > 0);

        productos.sort((a, b) => b.cantidad - a.cantidad);

        const top5 = productos.slice(0, 5);
        const bottom5 = [...productos].reverse().slice(0, 5);

        contenedorTop.innerHTML = top5.map((p, i) => `
            <div class="flex justify-between items-center p-2 bg-slate-800 rounded mb-1">
                <span>#${i+1} ${p.nombre}</span>
                <span class="font-bold text-emerald-400">${p.cantidad} u.</span>
            </div>
        `).join("");

        contenedorBottom.innerHTML = bottom5.map((p, i) => `
            <div class="flex justify-between items-center p-2 bg-slate-800 rounded mb-1">
                <span>#${i+1} ${p.nombre}</span>
                <span class="font-bold text-rose-400">${p.cantidad} u.</span>
            </div>
        `).join("");
    },

    renderGraficoEvolucionTiempoPrep() {
        const ctx = document.getElementById("chartPyaTiempoPrep")?.getContext("2d");
        if (!ctx) return;

        const labels = this.datosGral.map(r => r["Pya"]);
        const valores = this.datosGral.map(r => this.limpiarNumero(r["tiempo promedio de preparacion"]));

        this.crearOReemplazarChart("tiempoPrep", ctx, {
            type: "line",
            data: {
                labels: labels,
                datasets: [{
                    label: "Preparación (min)",
                    data: valores,
                    borderColor: "#F59E0B",
                    backgroundColor: "rgba(245, 158, 11, 0.1)",
                    fill: true,
                    tension: 0.3
                }]
            },
            options: this.getOpcionesBase()
        });
    },

    renderGraficoTiempoNoDisponible() {
        const ctx = document.getElementById("chartPyaTiempoNoDisp")?.getContext("2d");
        if (!ctx) return;

        const labels = this.datosGral.map(r => r["Pya"]);
        const valoresMinutos = this.datosGral.map(r => this.limpiarNumero(r["tiempo no disponible"]));

        this.crearOReemplazarChart("tiempoNoDisp", ctx, {
            type: "bar",
            data: {
                labels: labels,
                datasets: [{
                    label: "Tiempo No Disponible",
                    data: valoresMinutos,
                    backgroundColor: "#8B5CF6",
                    borderRadius: 4
                }]
            },
            options: {
                ...this.getOpcionesBase(),
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: (context) => `No Disponible: ${this.formatearMinutos(context.raw)}`
                        }
                    }
                }
            }
        });
    },

    renderGraficoPorcentajeEntrega() {
        const ctx = document.getElementById("chartPyaPorcentajeEntrega")?.getContext("2d");
        if (!ctx) return;

        const labels = this.datosGral.map(r => r["Pya"]);
        const valores = this.datosGral.map(r => this.limpiarNumero(r["porcenaje de listo para la entrega"]));

        this.crearOReemplazarChart("porcentajeEntrega", ctx, {
            type: "line",
            data: {
                labels: labels,
                datasets: [{
                    label: "% Listo para Entrega",
                    data: valores,
                    borderColor: "#10B981",
                    borderWidth: 3,
                    tension: 0.2
                }]
            },
            options: {
                ...this.getOpcionesBase(),
                scales: {
                    y: { max: 100, min: 0, ticks: { color: "#94A3B8", callback: v => `${v}%` } },
                    x: { ticks: { color: "#94A3B8" } }
                }
            }
        });
    },

    renderGraficoReclamos() {
        const ctx = document.getElementById("chartPyaReclamos")?.getContext("2d");
        if (!ctx) return;

        const labels = this.datosGral.map(r => r["Pya"]);
        const valores = this.datosGral.map(r => this.limpiarNumero(r["pedidos con reclamos"]));

        this.crearOReemplazarChart("reclamos", ctx, {
            type: "bar",
            data: {
                labels: labels,
                datasets: [{
                    label: "Reclamos",
                    data: valores,
                    backgroundColor: "#EF4444",
                    borderRadius: 4
                }]
            },
            options: this.getOpcionesBase()
        });
    },

    crearOReemplazarChart(key, ctx, config) {
        if (this.graficos[key]) {
            this.graficos[key].destroy();
        }
        this.graficos[key] = new Chart(ctx, config);
    },

    getOpcionesBase() {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { ticks: { color: "#94A3B8" }, grid: { color: "rgba(255,255,255,0.05)" } },
                x: { ticks: { color: "#94A3B8" }, grid: { display: false } }
            }
        };
    }
};

window.ModuloPedidosYa = ModuloPedidosYa;