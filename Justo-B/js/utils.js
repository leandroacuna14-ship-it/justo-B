function mesActual(){

    return document.getElementById("mesActual").selectedIndex;

}

function mesComparacion(){

    return document.getElementById("mesComparacion").selectedIndex;

}
function convertirNumero(valor){

    if(valor === "" || valor == null){
        return 0;
    }

    if(typeof valor === "number"){
        return valor;
    }

    valor = valor.toString().trim();

    valor = valor.replace("%","");

    valor = valor.replace(",", ".");

    return parseFloat(valor);

}

function esPorcentaje(indicador){

    return indicador.includes("%");

}

function formatearValor(valor, indicador){

    if(valor === "" || valor == null){
        return "-";
    }

    if(esPorcentaje(indicador)){

        let numero = convertirNumero(valor);

        if(numero <= 1){
            numero *= 100;
        }

        return numero.toFixed(1) + "%";

    }

    return Number(valor).toLocaleString("es-AR");

}