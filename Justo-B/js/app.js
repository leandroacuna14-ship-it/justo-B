window.onload = async () => {
    await cargarDatos();
    iniciarDashboard();

    if (window.ModuloMozos) ModuloMozos.iniciar();
    if (window.ModuloPrecios) ModuloPrecios.iniciar();
    if (window.ModuloDelivery) ModuloDelivery.iniciar();
    if (window.ModuloPedidosYa) ModuloPedidosYa.iniciar();
    if (window.ModuloCocina) ModuloCocina.iniciar();
};

async function mostrar(seccion, elemento) {
    // 1. Oculta todos los módulos dentro de .contenido
    document.querySelectorAll(".contenido > div:not(.sidebar), #contenido-principal > div, .modulo")
        .forEach(div => {
            if (div.id !== "contenido-principal") {
                div.style.display = "none";
            }
        });

    // 2. Ocultar las secciones específicas
    const secciones = ["general", "mozos", "cocina", "delivery", "pedidosya", "precios", "seccionPrecios"];
    secciones.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
    });

    // 3. Mostrar la sección elegida (soporta si el ID es 'precios' o 'seccionPrecios')
    let seccionSeleccionada = document.getElementById(seccion);
    if (!seccionSeleccionada && seccion === "precios") {
        seccionSeleccionada = document.getElementById("seccionPrecios");
    }

    if (seccionSeleccionada) {
        seccionSeleccionada.style.display = "block";
    }

    // 4. Gestionar la clase activa en la barra lateral
    document.querySelectorAll(".sidebar li")
        .forEach(li => li.classList.remove("activo"));

    if (elemento) elemento.classList.add("activo");

    // 5. Elementos globales del resumen
    const header = document.querySelector("header");
    const estado = document.getElementById("estadoGeneral");
    const kpis = document.getElementById("kpis");

    if (seccion === "general") {
        if (header) header.style.display = "";
        if (estado) estado.style.display = "";
        if (kpis) kpis.style.display = "";
    } else {
        if (header) header.style.display = "none";
        if (estado) estado.style.display = "none";
        if (kpis) kpis.style.display = "none";
    }

    // --- MÓDULO MOZOS ---
    if (seccion === "mozos" && window.ModuloMozos) {
        if (!ModuloMozos.datos || !ModuloMozos.datos.length) {
            ModuloMozos.iniciar();
        } else {
            ModuloMozos.actualizar();
        }
    }

   
// --- MÓDULO DELIVERY ---
if (seccion === "delivery" && window.ModuloDelivery) {
    if (!ModuloDelivery.datos || !ModuloDelivery.datos.length) {
        ModuloDelivery.iniciar();
    } else {
        ModuloDelivery.actualizar();
    }
}

    // --- 🚨 MÓDULO PRECIOS (AGREGADO) ---
    if ((seccion === "precios" || seccion === "seccionPrecios") && window.ModuloPrecios) {
        if (!ModuloPrecios.datos || !ModuloPrecios.datos.length) {
            ModuloPrecios.iniciar();
        } else {
            ModuloPrecios.actualizar();
        }
    }
    // --- MÓDULO PEDIDOS YA ---
    if ((seccion === "pedidosya" || seccion === "pedidosYa" || seccion === "seccionPedidosYa") && window.ModuloPedidosYa) {
        if (!ModuloPedidosYa.datosGral || !ModuloPedidosYa.datosGral.length) {
            ModuloPedidosYa.iniciar();
        } else {
            ModuloPedidosYa.renderizarTodo();
        }
    }
    // --- 👨‍🍳 MÓDULO COCINA (AGREGADO) ---
    if (seccion === "cocina" && window.ModuloCocina) {
        if (!ModuloCocina.datos) {
            ModuloCocina.iniciar();
        } else {
            if (typeof ModuloCocina.actualizar === "function") {
                ModuloCocina.actualizar();
            }
        }
    }
}