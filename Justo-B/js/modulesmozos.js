const Mozos = {

    datos: [],

    ui: {},

    iniciar() {

        console.log("✅ Módulo Mozos iniciado");

        this.obtenerElementos();

        this.cargarFiltros();

    },

    obtenerElementos() {

        this.ui = {

            periodo: document.getElementById("periodoMozos"),

            fecha: document.getElementById("fechaMozos"),

            mozo: document.getElementById("mozoSeleccionado"),

            kpis: document.getElementById("kpisMozos"),

            ranking: document.getElementById("graficoRankingMozos"),

            evolucion: document.getElementById("graficoEvolucionMozos"),

            cumplimiento: document.getElementById("graficoCumplimientoMozos"),

            tabla: document.getElementById("tablaMozos")

        };

    },

    cargarFiltros() {

        console.log("📅 Cargando filtros...");

    }

};