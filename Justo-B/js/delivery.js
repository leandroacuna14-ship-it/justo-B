// ==========================================
// GASTRO BI - MÓDULO DELIVERY
// ==========================================

const ModuloDelivery = {

    datos: [],
    platos: [],

    chartMensual: null,
    chartDia: null,
    chartRapiboy: null,


    // ==========================================
    // INICIAR
    // ==========================================

    iniciar() {

        console.log("🚚 Iniciando módulo Delivery...");

        if (!window.datosDashboard) {
            console.warn("⚠️ datosDashboard todavía no está disponible.");
            return;
        }

        // --------------------------------------
        // DATOS DELIVERY
        // --------------------------------------

        this.datos = Array.isArray(window.datosDashboard.deliveryRes)
            ? window.datosDashboard.deliveryRes
            : [];

        // --------------------------------------
        // DATOS PLATOS
        // --------------------------------------

        this.platos = Array.isArray(window.datosDashboard.masVendidoDelivery)
            ? window.datosDashboard.masVendidoDelivery
            : [];

        console.log("🚚 Delivery registros:", this.datos.length);
        console.log("🍽️ Platos registros:", this.platos.length);

        if (this.datos.length === 0) {
            console.warn("⚠️ No hay datos en deliveryRes.");
        }

        this.cargarFiltroMes();

        this.actualizar();
    },


    // ==========================================
    // CONVERTIR CUALQUIER FECHA A YYYY-MM
    // ==========================================

    obtenerClaveMes(valor) {

        if (
            valor === null ||
            valor === undefined ||
            valor === ""
        ) {
            return null;
        }

        // --------------------------------------
        // SI YA ES YYYY-MM
        // --------------------------------------

        const texto = String(valor).trim();

        const matchYM = texto.match(/^(\d{4})-(\d{2})$/);

        if (matchYM) {
            return `${matchYM[1]}-${matchYM[2]}`;
        }

        // --------------------------------------
        // FORMATO YYYY-MM-DD
        // --------------------------------------

        const matchFecha = texto.match(
            /^(\d{4})-(\d{2})-(\d{2})/
        );

        if (matchFecha) {
            return `${matchFecha[1]}-${matchFecha[2]}`;
        }

        // --------------------------------------
        // FECHAS TIPO:
        // Sun Jun 01 2025...
        // --------------------------------------

        const fecha = new Date(valor);

        if (!isNaN(fecha.getTime())) {

            return `${fecha.getFullYear()}-${String(
                fecha.getMonth() + 1
            ).padStart(2, "0")}`;
        }

        return null;
    },


    // ==========================================
    // NOMBRE DEL MES
    // ==========================================

    nombreMes(clave) {

        if (!clave) return "Sin mes";

        const partes = clave.split("-");

        if (partes.length !== 2) {
            return clave;
        }

        const año = Number(partes[0]);
        const mes = Number(partes[1]);

        const nombres = [
            "Enero",
            "Febrero",
            "Marzo",
            "Abril",
            "Mayo",
            "Junio",
            "Julio",
            "Agosto",
            "Septiembre",
            "Octubre",
            "Noviembre",
            "Diciembre"
        ];

        if (
            !año ||
            !mes ||
            mes < 1 ||
            mes > 12
        ) {
            return clave;
        }

        return `${nombres[mes - 1]} ${año}`;
    },


    // ==========================================
    // ORDENAR MESES
    // ==========================================

    ordenarClavesMes(claves) {

        return [...new Set(claves.filter(Boolean))]
            .sort((a, b) => a.localeCompare(b));
    },


    // ==========================================
    // FILTRO DE MESES
    // ==========================================

    cargarFiltroMes() {

        const select =
            document.getElementById("selectMesDelivery");

        if (!select) {
            console.warn(
                "⚠️ No existe #selectMesDelivery"
            );
            return;
        }

        const mesesSet = new Set();


        // --------------------------------------
        // SACAR MESES DE DELIVERY_RES
        // --------------------------------------

        this.datos.forEach(row => {

            const posibles = [
                row.Mes,
                row.Fecha,
                row.fecha,
                row.FechaPedido,
                row["Fecha / Pedido"],
                row.Dia
            ];

            for (const valor of posibles) {

                const clave =
                    this.obtenerClaveMes(valor);

                if (clave) {
                    mesesSet.add(clave);
                    break;
                }
            }
        });


        // --------------------------------------
        // ORDENAR
        // --------------------------------------

        const meses =
            this.ordenarClavesMes(
                [...mesesSet]
            );


        console.log(
            "📅 Meses disponibles Delivery:",
            meses
        );


        // --------------------------------------
        // RECREAR SELECT
        // --------------------------------------

        select.innerHTML = `
            <option value="TODOS">
                Todas las fechas (Acumulado)
            </option>
        `;


        meses.forEach(clave => {

            const option =
                document.createElement("option");

            option.value = clave;

            option.textContent =
                this.nombreMes(clave);

            select.appendChild(option);
        });


        // --------------------------------------
        // EVENTO
        // --------------------------------------

        select.onchange = () => {

            console.log(
                "📅 Mes seleccionado:",
                select.value
            );

            this.actualizar();
        };
    },


    // ==========================================
    // OBTENER DATOS FILTRADOS
    // ==========================================

    obtenerDatosFiltrados() {

        const select =
            document.getElementById(
                "selectMesDelivery"
            );

        const filtro =
            select
                ? select.value
                : "TODOS";


        if (filtro === "TODOS") {
            return [...this.datos];
        }


        return this.datos.filter(row => {

            const posibles = [
                row.Mes,
                row.Fecha,
                row.fecha,
                row.FechaPedido,
                row["Fecha / Pedido"],
                row.Dia
            ];


            return posibles.some(valor => {

                return (
                    this.obtenerClaveMes(valor)
                    === filtro
                );

            });

        });
    },


    // ==========================================
    // LIMPIAR NÚMEROS
    // ==========================================

    limpiarNumero(valor) {

        if (
            valor === null ||
            valor === undefined ||
            valor === ""
        ) {
            return 0;
        }

        if (typeof valor === "number") {
            return valor;
        }


        let texto =
            String(valor)
                .trim()
                .replace(/\$/g, "")
                .replace(/\s/g, "");


        // --------------------------------------
        // NÚMERO ARGENTINO
        // 1.234,56
        // --------------------------------------

        if (
            texto.includes(".") &&
            texto.includes(",")
        ) {

            texto =
                texto
                    .replace(/\./g, "")
                    .replace(",", ".");

        }

        // --------------------------------------
        // 1234,56
        // --------------------------------------

        else if (texto.includes(",")) {

            texto =
                texto.replace(",", ".");

        }

        // --------------------------------------
        // 1234.56
        // --------------------------------------

        const numero =
            parseFloat(texto);


        return isNaN(numero)
            ? 0
            : numero;
    },


    // ==========================================
    // BUSCAR COLUMNA
    // ==========================================

    obtenerClave(row, patrones) {

        const claves =
            Object.keys(row || {});


        return claves.find(clave => {

            const normalizada =
                String(clave)
                    .toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .trim();


            return patrones.some(patron =>
                normalizada.includes(
                    patron.toLowerCase()
                )
            );

        });
    },


    // ==========================================
    // OBTENER VALOR DE COLUMNA
    // ==========================================

    obtenerValor(row, patrones) {

        const clave =
            this.obtenerClave(
                row,
                patrones
            );

        if (!clave) {
            return 0;
        }

        return this.limpiarNumero(
            row[clave]
        );
    },


    // ==========================================
    // ACTUALIZAR TODO
    // ==========================================

    actualizar() {

        const datosFiltrados =
            this.obtenerDatosFiltrados();


        console.log(
            "🚚 Datos filtrados:",
            datosFiltrados.length
        );


        // --------------------------------------
        // KPIs
        // RESPETAN FILTRO
        // --------------------------------------

        this.renderKPIs(
            datosFiltrados
        );


        // --------------------------------------
        // HISTÓRICO MENSUAL
        // NO RESPETA FILTRO
        // --------------------------------------

        this.renderGraficoMensual(
            this.datos
        );


        // --------------------------------------
        // PEDIDOS POR DÍA
        // RESPETA FILTRO
        // --------------------------------------

        this.renderGraficoDia(
            datosFiltrados
        );


        // --------------------------------------
        // RAPIBOY / COMISIÓN
        // NO RESPETA FILTRO
        // --------------------------------------

        this.renderGraficoRapiboy(
            this.datos
        );


        // --------------------------------------
        // TOP PLATOS
        // RESPETA FILTRO
        // --------------------------------------

        this.renderTopPlatos();
    },


    // ==========================================
    // KPIs
    // ==========================================

    renderKPIs(datos) {

        const contenedor =
            document.getElementById(
                "kpisDelivery"
            );

        if (!contenedor) {
            return;
        }


        let pedidos = 0;
        let ventas = 0;
        let rapiboy = 0;
        let comision = 0;


        datos.forEach(row => {

            pedidos +=
                this.obtenerValor(
                    row,
                    [
                        "pedidos",
                        "cantidad"
                    ]
                );


            ventas +=
                this.obtenerValor(
                    row,
                    [
                        "monto",
                        "total",
                        "ventas",
                        "venta total"
                    ]
                );


            rapiboy +=
                this.obtenerValor(
                    row,
                    [
                        "rapiboy"
                    ]
                );


            comision +=
                this.obtenerValor(
                    row,
                    [
                        "comision"
                    ]
                );

        });


        const ticket =
            pedidos > 0
                ? ventas / pedidos
                : 0;


        contenedor.innerHTML = `

            <div class="kpi-card">
                <span>🚚 Pedidos Delivery</span>
                <strong>
                    ${pedidos.toLocaleString("es-AR")}
                </strong>
            </div>

            <div class="kpi-card">
                <span>💰 Ventas Delivery</span>
                <strong>
                    $${Math.round(
                        ventas
                    ).toLocaleString("es-AR")}
                </strong>
            </div>

            <div class="kpi-card">
                <span>🎫 Ticket Promedio</span>
                <strong>
                    $${Math.round(
                        ticket
                    ).toLocaleString("es-AR")}
                </strong>
            </div>

            <div class="kpi-card">
                <span>🚴 Rapiboy</span>
                <strong>
                    $${Math.round(
                        rapiboy
                    ).toLocaleString("es-AR")}
                </strong>
            </div>

            <div class="kpi-card">
                <span>💸 Comisión</span>
                <strong>
                    $${Math.round(
                        comision
                    ).toLocaleString("es-AR")}
                </strong>
            </div>

        `;
    },


    // ==========================================
    // HISTÓRICO DE PEDIDOS POR MES
    // SIEMPRE TODOS LOS MESES
    // ==========================================

    renderGraficoMensual(datos) {

        const canvas =
            document.getElementById(
                "chartPedidosMensuales"
            );

        if (!canvas) return;


        const mensual = {};


        datos.forEach(row => {

            const posibles = [
                row.Mes,
                row.Fecha,
                row.fecha,
                row.FechaPedido,
                row["Fecha / Pedido"],
                row.Dia
            ];


            let clave = null;


            for (const valor of posibles) {

                clave =
                    this.obtenerClaveMes(
                        valor
                    );

                if (clave) break;
            }


            if (!clave) return;


            if (!mensual[clave]) {
                mensual[clave] = 0;
            }


            mensual[clave] +=
                this.obtenerValor(
                    row,
                    [
                        "pedidos",
                        "cantidad"
                    ]
                );
        });


        const claves =
            this.ordenarClavesMes(
                Object.keys(mensual)
            );


        const labels =
            claves.map(clave =>
                this.nombreMes(clave)
            );


        const valores =
            claves.map(clave =>
                mensual[clave]
            );


        if (this.chartMensual) {
            this.chartMensual.destroy();
        }


        this.chartMensual =
            new Chart(
                canvas,
                {

                    type: "bar",

                    data: {

                        labels: labels,

                        datasets: [{

                            label: "Pedidos",

                            data: valores,

                            backgroundColor:
                                "#38bdf8",

                            borderRadius: 8

                        }]
                    },


                    options: {

                        responsive: true,

                        maintainAspectRatio: false,


                        plugins: {

                            legend: {

                                labels: {
                                    color:
                                        "#f8fafc"
                                }
                            },


                            tooltip: {

                                callbacks: {

                                    label:
                                        function(context) {

                                            return `Pedidos: ${
                                                Number(
                                                    context.raw
                                                ).toLocaleString(
                                                    "es-AR"
                                                )
                                            }`;

                                        }
                                }
                            }
                        },


                        scales: {

                            x: {

                                ticks: {
                                    color:
                                        "#94a3b8"
                                },

                                grid: {
                                    color:
                                        "#334155"
                                }
                            },


                            y: {

                                beginAtZero:
                                    true,

                                ticks: {
                                    color:
                                        "#94a3b8"
                                },

                                grid: {
                                    color:
                                        "#334155"
                                }
                            }
                        }
                    }
                }
            );
    },


    // ==========================================
    // PEDIDOS POR DÍA DE SEMANA
    // RESPETA FILTRO
    // ==========================================

    renderGraficoDia(datos) {

        const canvas =
            document.getElementById(
                "chartPedidosPorDia"
            );

        if (!canvas) return;


        const ordenDias = [
            "martes",
            "miércoles",
            "jueves",
            "viernes",
            "sábado",
            "domingo"
        ];


        const dias = {};


        ordenDias.forEach(dia => {
            dias[dia] = 0;
        });


        datos.forEach(row => {

            let dia =
                row.dia ||
                row.Dia ||
                "";


            dia =
                String(dia)
                    .toLowerCase()
                    .trim();


            if (
                dia.includes("martes")
            ) {
                dia = "martes";
            }

            else if (
                dia.includes("miércoles") ||
                dia.includes("miercoles")
            ) {
                dia = "miércoles";
            }

            else if (
                dia.includes("jueves")
            ) {
                dia = "jueves";
            }

            else if (
                dia.includes("viernes")
            ) {
                dia = "viernes";
            }

            else if (
                dia.includes("sábado") ||
                dia.includes("sabado")
            ) {
                dia = "sábado";
            }

            else if (
                dia.includes("domingo")
            ) {
                dia = "domingo";
            }

            else {
                return;
            }


            dias[dia] +=
                this.obtenerValor(
                    row,
                    [
                        "pedidos",
                        "cantidad"
                    ]
                );
        });


        const labels =
            ordenDias.map(dia =>
                dia.charAt(0).toUpperCase() +
                dia.slice(1)
            );


        const valores =
            ordenDias.map(dia =>
                dias[dia]
            );


        if (this.chartDia) {
            this.chartDia.destroy();
        }


        this.chartDia =
            new Chart(
                canvas,
                {

                    type: "bar",

                    data: {

                        labels: labels,

                        datasets: [{

                            label:
                                "Pedidos",

                            data:
                                valores,

                            backgroundColor:
                                "#a855f7",

                            borderRadius:
                                8
                        }]
                    },


                    options: {

                        responsive: true,

                        maintainAspectRatio:
                            false,


                        plugins: {

                            legend: {

                                labels: {
                                    color:
                                        "#f8fafc"
                                }
                            }
                        },


                        scales: {

                            x: {

                                ticks: {
                                    color:
                                        "#94a3b8"
                                },

                                grid: {
                                    color:
                                        "#334155"
                                }
                            },


                            y: {

                                beginAtZero:
                                    true,

                                ticks: {
                                    color:
                                        "#94a3b8"
                                },

                                grid: {
                                    color:
                                        "#334155"
                                }
                            }
                        }
                    }
                }
            );
    },


    // ==========================================
    // RAPIBOY VS COMISIÓN
    //
    // EVOLUCIÓN HISTÓRICA
    // % SOBRE VENTAS DE CADA MES
    // NO RESPETA FILTRO
    // ==========================================

    renderGraficoRapiboy(datos) {

        const canvas =
            document.getElementById(
                "chartAumentoRapiboy"
            );

        if (!canvas) return;


        const mensual = {};


        datos.forEach(row => {

            const posibles = [
                row.Mes,
                row.Fecha,
                row.fecha,
                row.FechaPedido,
                row["Fecha / Pedido"],
                row.Dia
            ];


            let clave = null;


            for (const valor of posibles) {

                clave =
                    this.obtenerClaveMes(
                        valor
                    );

                if (clave) break;
            }


            if (!clave) return;


            if (!mensual[clave]) {

                mensual[clave] = {

                    ventas: 0,
                    rapiboy: 0,
                    comision: 0

                };
            }


            mensual[clave].ventas +=
                this.obtenerValor(
                    row,
                    [
                        "monto",
                        "total",
                        "ventas",
                        "venta total"
                    ]
                );


            mensual[clave].rapiboy +=
                this.obtenerValor(
                    row,
                    [
                        "rapiboy"
                    ]
                );


            mensual[clave].comision +=
                this.obtenerValor(
                    row,
                    [
                        "comision"
                    ]
                );

        });


        const claves =
            this.ordenarClavesMes(
                Object.keys(mensual)
            );


        const labels =
            claves.map(clave =>
                this.nombreMes(clave)
            );


        const porcentajeRapiboy =
            claves.map(clave => {

                const item =
                    mensual[clave];

                return item.ventas > 0
                    ? (
                        item.rapiboy /
                        item.ventas
                    ) * 100
                    : 0;
            });


        const porcentajeComision =
            claves.map(clave => {

                const item =
                    mensual[clave];

                return item.ventas > 0
                    ? (
                        item.comision /
                        item.ventas
                    ) * 100
                    : 0;
            });


        if (this.chartRapiboy) {
            this.chartRapiboy.destroy();
        }


        this.chartRapiboy =
            new Chart(
                canvas,
                {

                    type: "line",

                    data: {

                        labels: labels,

                        datasets: [

                            {

                                label:
                                    "% Rapiboy",

                                data:
                                    porcentajeRapiboy,

                                borderColor:
                                    "#ef4444",

                                backgroundColor:
                                    "#ef4444",

                                tension:
                                    0.3,

                                fill:
                                    false
                            },


                            {

                                label:
                                    "% Comisión",

                                data:
                                    porcentajeComision,

                                borderColor:
                                    "#f59e0b",

                                backgroundColor:
                                    "#f59e0b",

                                tension:
                                    0.3,

                                fill:
                                    false
                            }

                        ]
                    },


                    options: {

                        responsive: true,

                        maintainAspectRatio:
                            false,


                        plugins: {

                            legend: {

                                labels: {
                                    color:
                                        "#f8fafc"
                                }
                            },


                            tooltip: {

                                callbacks: {

                                    label:
                                        function(context) {

                                            return `${
                                                context.dataset.label
                                            }: ${
                                                Number(
                                                    context.raw
                                                ).toFixed(1)
                                            }%`;

                                        }
                                }
                            }
                        },


                        scales: {

                            x: {

                                ticks: {
                                    color:
                                        "#94a3b8"
                                },

                                grid: {
                                    color:
                                        "#334155"
                                }
                            },


                            y: {

                                beginAtZero:
                                    true,

                                ticks: {

                                    color:
                                        "#94a3b8",

                                    callback:
                                        function(value) {

                                            return value + "%";

                                        }
                                },

                                grid: {
                                    color:
                                        "#334155"
                                }
                            }
                        }
                    }
                }
            );
    },


    // ==========================================
    // TOP 5 PLATOS
    //
    // TODOS:
    // SUMA TODOS LOS MESES
    //
    // FILTRO:
    // USA SOLO LA COLUMNA DEL MES
    // ==========================================

    renderTopPlatos() {

        const contenedorTop =
            document.getElementById(
                "topPlatosMasVendidos"
            );


        const contenedorBottom =
            document.getElementById(
                "topPlatosMenosVendidos"
            );


        if (!this.platos.length) {

            if (contenedorTop) {

                contenedorTop.innerHTML =
                    `<span style="color:#94a3b8;">
                        Sin datos.
                    </span>`;
            }


            if (contenedorBottom) {

                contenedorBottom.innerHTML =
                    `<span style="color:#94a3b8;">
                        Sin datos.
                    </span>`;
            }

            return;
        }


        const select =
            document.getElementById(
                "selectMesDelivery"
            );


        const filtro =
            select
                ? select.value
                : "TODOS";


        // ======================================
        // DETECTAR COLUMNA DEL PLATO
        // ======================================

        const claves =
            Object.keys(
                this.platos[0] || {}
            );


        const claveNombre =
            claves.find(clave => {

                const texto =
                    String(clave)
                        .toLowerCase()
                        .normalize("NFD")
                        .replace(
                            /[\u0300-\u036f]/g,
                            ""
                        );


                return (
                    texto === "delivery" ||
                    texto.includes("plato") ||
                    texto.includes("producto") ||
                    texto.includes("nombre")
                );

            });


        if (!claveNombre) {

            console.warn(
                "⚠️ No se encontró columna de plato.",
                claves
            );

            return;
        }


        // ======================================
        // DETECTAR COLUMNAS DE MESES
        // ======================================

        const columnasMeses =
            claves.filter(clave => {

                if (
                    clave ===
                    claveNombre
                ) {
                    return false;
                }


                return (
                    this.obtenerClaveMes(
                        clave
                    ) !== null
                );

            });


        console.log(
            "🍽️ Columnas de meses detectadas:",
            columnasMeses
        );


        // ======================================
        // MAPEAR COLUMNAS
        // ======================================

        const mapaMeses = {};


        columnasMeses.forEach(columna => {

            const claveMes =
                this.obtenerClaveMes(
                    columna
                );


            if (claveMes) {

                mapaMeses[claveMes] =
                    columna;

            }

        });


        console.log(
            "📅 Mapa columnas platos:",
            mapaMeses
        );


        // ======================================
        // CREAR RANKING
        // ======================================

        const resumen = {};


        this.platos.forEach(row => {

            const nombre =
                row[claveNombre];


            if (
                nombre === null ||
                nombre === undefined ||
                String(nombre).trim() === ""
            ) {
                return;
            }


            const nombreLimpio =
                String(nombre).trim();


            let cantidad = 0;


            // ----------------------------------
            // TODOS
            // ----------------------------------

            if (
                filtro === "TODOS"
            ) {

                columnasMeses.forEach(columna => {

                    cantidad +=
                        this.limpiarNumero(
                            row[columna]
                        );

                });

            }


            // ----------------------------------
            // MES ESPECÍFICO
            // ----------------------------------

            else {

                const columna =
                    mapaMeses[filtro];


                if (columna) {

                    cantidad =
                        this.limpiarNumero(
                            row[columna]
                        );

                }
            }


            // ----------------------------------
            // IGNORAR VACÍOS Y CEROS
            // ----------------------------------

            if (cantidad <= 0) {
                return;
            }


            resumen[nombreLimpio] =
                (
                    resumen[nombreLimpio] ||
                    0
                ) + cantidad;

        });


        // ======================================
        // ORDENAR
        // ======================================

        const ranking =
            Object.entries(
                resumen
            ).sort(
                (a, b) =>
                    b[1] - a[1]
            );


        const top5 =
            ranking.slice(0, 5);


        const bottom5 =
            [...ranking]
                .sort(
                    (a, b) =>
                        a[1] - b[1]
                )
                .slice(0, 5);


        // ======================================
        // MOSTRAR TOP 5
        // ======================================

        if (contenedorTop) {

            if (!top5.length) {

                contenedorTop.innerHTML =
                    `<span style="color:#94a3b8;">
                        No hay ventas para este período.
                    </span>`;

            } else {

                contenedorTop.innerHTML =
                    top5.map(
                        (item, index) => `

                            <div style="
                                display:flex;
                                justify-content:space-between;
                                align-items:center;
                                padding:8px;
                                background:#273449;
                                border-radius:6px;
                            ">

                                <span>
                                    ${index + 1}.
                                    ${item[0]}
                                </span>

                                <strong>
                                    ${item[1].toLocaleString(
                                        "es-AR"
                                    )}
                                </strong>

                            </div>

                        `
                    ).join("");
            }
        }


        // ======================================
        // MOSTRAR MENOS VENDIDOS
        // ======================================

        if (contenedorBottom) {

            if (!bottom5.length) {

                contenedorBottom.innerHTML =
                    `<span style="color:#94a3b8;">
                        No hay ventas para este período.
                    </span>`;

            } else {

                contenedorBottom.innerHTML =
                    bottom5.map(
                        (item, index) => `

                            <div style="
                                display:flex;
                                justify-content:space-between;
                                align-items:center;
                                padding:8px;
                                background:#273449;
                                border-radius:6px;
                            ">

                                <span>
                                    ${index + 1}.
                                    ${item[0]}
                                </span>

                                <strong>
                                    ${item[1].toLocaleString(
                                        "es-AR"
                                    )}
                                </strong>

                            </div>

                        `
                    ).join("");
            }
        }
    }

};


// ==========================================
// HACER GLOBAL
// ==========================================

window.ModuloDelivery =
    ModuloDelivery;


// ==========================================
// INICIO
// ==========================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        setTimeout(() => {

            if (
                window.datosDashboard &&
                window.datosDashboard.deliveryRes
            ) {

                ModuloDelivery.iniciar();

            } else {

                console.warn(
                    "⚠️ Delivery: datosDashboard todavía no cargó."
                );

            }

        }, 300);

    }
);