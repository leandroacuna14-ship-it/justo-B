function iniciarDashboard() {
    console.table(datosDashboard.indicadores);
    console.log(Object.keys(datosDashboard.indicadores));
    cargarSelectMeses();
    actualizarFecha();
    crearKPIs();
    crearGrafico("Cubiertos");
    crearHighlights(); 
    crearResumen();


}
function cargarSelectMeses() {
    const mesActual = document.getElementById("mesActual");
    const mesComparacion = document.getElementById("mesComparacion");
    const selector = document.getElementById("indicadorGrafico");

selector.addEventListener("change", function(){

    crearGrafico(this.value);

});

   mesActual.addEventListener("change",()=>{

    crearKPIs();
    actualizarEstadoGeneral();
    actualizarResumen();
    crearGrafico(document.getElementById("indicadorGrafico").value);
    crearResumen();

});
    mesComparacion.addEventListener("change",()=>{

    crearKPIs();
    actualizarEstadoGeneral();
    actualizarResumen();
    crearGrafico(document.getElementById("indicadorGrafico").value);
    crearResumen();

});

    // Llenar los selectores con los meses disponibles
    datosDashboard.meses.forEach(mes => {
        mesActual.innerHTML += `<option value="${mes}">${mes}</option>`;
        mesComparacion.innerHTML += `<option value="${mes}">${mes}</option>`;
    });

    // Seleccionar meses por defecto (antepenúltimo y penúltimo)
    mesActual.selectedIndex = datosDashboard.meses.length - 2;
    mesComparacion.selectedIndex = datosDashboard.meses.length - 3;

    // EVENTOS CORREGIDOS (Separados y limpios)
    mesActual.addEventListener("change", () => {
        crearKPIs();
    });

    mesComparacion.addEventListener("change", () => {
        crearKPIs();
    });
}
function obtenerValor(indicador, nombreMes){
        const indice = obtenerIndiceMes(nombreMes);

    console.log(indicador, nombreMes, indice);

    if(indice === -1) return null;

    return datosDashboard.indicadores[indicador][indice];

}
function crearKPIs() {

    const contenedor = document.getElementById("kpis");
    contenedor.innerHTML = "";

    const actual = document.getElementById("mesActual").selectedIndex;
    const comparacion = document.getElementById("mesComparacion").selectedIndex;

    const configuracion = [
        { nombre: "Cubiertos", icono: "👥" },
        { nombre: "Delivery", icono: "🛵" },
        { nombre: "Pedido Ya", icono: "📱" },
        { nombre: "Menú Ejecutivo", icono: "🍽️" },
        { nombre: "Aumento de Carta %", icono: "💰" },
        { nombre: "Aumento mercaderia %", icono: "📦" }
    ];

    configuracion.forEach(item => {

        const actualValor = datosDashboard.indicadores[item.nombre][actual];
        const anteriorValor = datosDashboard.indicadores[item.nombre][comparacion];

        let variacion = "-";

        if (
            anteriorValor !== "" &&
            anteriorValor != 0 &&
            actualValor !== ""
        ) {
            variacion = (
                ((actualValor - anteriorValor) / anteriorValor) * 100
            ).toFixed(1) + "%";
        }

        let clase = "gris";

        if (variacion !== "-") {

            if (parseFloat(variacion) > 0)
                clase = "verde";

            if (parseFloat(variacion) < 0)
                clase = "rojo";
        }
        
        const valorFormateado = formatearValor(actualValor, item.nombre);

contenedor.innerHTML += `
    <div class="kpi ${clase}">

        <div class="icono">${item.icono}</div>

        <div class="titulo">${item.nombre}</div>

        <div class="valor">${valorFormateado}</div>

        <div class="variacion ${clase}">
            ${variacion}
        </div>

    </div>
`;
                

    });
    crearGrafico("Cubiertos");
    actualizarEstadoGeneral();
    crearResumen();

}

function obtenerIndiceMes(nombreMes){

    return datosDashboard.meses.indexOf(nombreMes);

}
function actualizarFecha(){

    const elemento = document.getElementById("ultimaActualizacion");

    if(!elemento) return;

    const ahora = new Date();

    elemento.innerHTML = ahora.toLocaleString("es-AR");

}