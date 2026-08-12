class GastroBI {

    constructor(datos){

        this.datos = datos;

    }

    valor(indicador, indice){

        return this.datos.indicadores[indicador][indice];

    }

    comparar(indicador, actual, anterior){

        const a = Number(this.valor(indicador, actual));
        const b = Number(this.valor(indicador, anterior));

        if(!b) return null;

        return ((a-b)/b)*100;

    }

}
function actualizarResumen(){
     console.log("📋 Entró a actualizarResumen");

    const contenedor = document.getElementById("resumenEjecutivo");

    if(!contenedor) return;

    const mesActual = document.getElementById("mesActual").selectedIndex;
    const mesAnterior = document.getElementById("mesComparacion").selectedIndex;

    contenedor.innerHTML = "";

    Object.keys(datosDashboard.indicadores).forEach(indicador=>{

        const actual = Number(
            String(datosDashboard.indicadores[indicador][mesActual])
            .replace("%","")
            .replace(",",".")
        );

        const anterior = Number(
            String(datosDashboard.indicadores[indicador][mesAnterior])
            .replace("%","")
            .replace(",",".")
        );

        if(isNaN(actual) || isNaN(anterior)) return;

        const variacion=((actual-anterior)/anterior)*100;

        let icono="⚪";

        if(variacion>0) icono="🟢";

        if(variacion<0) icono="🔴";

        contenedor.innerHTML +=`

        <div class="resumen-item">

            <span>${icono}</span>

            <span>
                <strong>${indicador}</strong>
                ${variacion>=0?"aumentó":"disminuyó"}
                <strong>${Math.abs(variacion).toFixed(1)}%</strong>
            </span>

        </div>

        `;

    });

}