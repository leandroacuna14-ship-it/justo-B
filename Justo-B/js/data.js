/// ===============================
// GASTRO BI - DATA.JS
// ===============================

const URL_API = "https://script.google.com/macros/s/AKfycbw2s1cZkyilTT8M_Ro5JeDcmCZ4SE_19QlRSqgKemNRACklkmqD7lDX8UX-qvmQ1_kK/exec";

// Variable global para almacenar el estado
window.datosDashboard = null;

async function cargarDatos() {
    try {
        // 'redirect: follow' es vital para las peticiones a Google Apps Script
        const respuesta = await fetch(URL_API, {
            method: "GET",
            redirect: "follow"
        });

        // Validamos que el servidor responda OK (código HTTP 200)
        if (!respuesta.ok) {
            throw new Error(`Error en el servidor Google: ${respuesta.status}`);
        }

        // Leemos la respuesta
        const datos = await respuesta.json();

        // Validamos que hayamos recibido un objeto válido y no nulo
        if (!datos || typeof datos !== "object") {
            throw new Error("El formato de respuesta no es un JSON válido");
        }

        // Guardamos en la variable global
        window.datosDashboard = datos;

        console.log("✅ Datos cargados correctamente");
        console.log(window.datosDashboard);

        return window.datosDashboard;

    } catch (error) {
        console.error("❌ Error al cargar datos:", error);
        window.datosDashboard = null;
        return null;
    }
}

function limpiarValor(valor) {
    if (valor === "" || valor === null || valor === undefined) return null;
    if (typeof valor === "number") return valor;
    
    valor = valor.toString().trim();
    valor = valor.replace("%", "");
    valor = valor.replace(",", ".");
    
    const numero = parseFloat(valor);
    return isNaN(numero) ? null : numero;
}