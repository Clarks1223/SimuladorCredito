/**
 * Lógica para la Calculadora de Créditos (Sistema Francés y Alemán).
 * Variables renombradas para mayor claridad y legibilidad.
 */

// Inicializa la fecha actual al cargar la página
window.onload = function () {
    var fechaActual = new Date();
    var mes = fechaActual.getMonth() + 1;
    var dia = fechaActual.getDate();
    var anio = fechaActual.getFullYear();

    // Formato de dos dígitos
    if (dia < 10) dia = "0" + dia;
    if (mes < 10) mes = "0" + mes;

    document.getElementById("fechaActual").value = anio + "-" + mes + "-" + dia;
};

/**
 * Redondea un número (valor) a un número específico de decimales (numDecimales).
 * @param {number} valor - El valor a redondear.
 * @param {number} numDecimales - El número de decimales.
 * @returns {string} El valor redondeado como cadena con formato fijo.
 */
function redondearDecimales(valor, numDecimales) {
    const k = parseInt(numDecimales, 10);
    return (Math.round(parseFloat(valor) * Math.pow(10, k)) / Math.pow(10, k)).toFixed(k);
}

/**
 * Función principal que realiza el cálculo de la amortización.
 * @param {HTMLFormElement} form - El formulario de entrada (document.form1).
 */
function calcula(form) {
    event.preventDefault(); 

    // Contenedores del DOM
    const resultsDiv = document.getElementById('results');
    const formDiv = document.getElementById('creditFormContent');
    
    // Si ya se calculó, salimos
    if (formDiv.style.display === 'none') return; 

    // --- 1. Lectura y Validación de Datos (Variables Descriptivas) ---
    const montoCapital = parseFloat(document.form1.CAPITAL.value);
    const tasaEfectivaAnual = parseFloat(document.form1.TAE.value) / 100; // Tasa en formato decimal (ej. 0.2851)
    const numeroTotalPagos = parseInt(document.form1.PERIODO.value, 10);
    
    if (isNaN(montoCapital) || isNaN(numeroTotalPagos) || montoCapital <= 0 || numeroTotalPagos <= 0) {
        resultsDiv.innerHTML = '<div style="padding: 20px; background-color: #f8d7da; color: #721c24; border-radius: 8px;">Por favor, ingrese un monto a solicitar y un número de cuotas válidos y mayores a cero.</div>';
        return;
    }

    const periodosGracia = parseInt(document.form1.DIFERIDO.value, 10);
    // const razonGeometrica = parseFloat(document.form1.RAZON.value) / 100; // Variable no usada en la lógica Alemán actual, mantenida por compatibilidad.
    const pagosPorAnio = parseInt(document.form1.CUOTA.options[document.form1.CUOTA.selectedIndex].value, 10);
    
    const esDetallado = document.form1.VISTA[0].checked;
    const esFrances = document.form1.METODO[0].checked;
    const esAleman = document.form1.METODO[1].checked;
    const pagaInteresGracia = document.form1.INCARENCIA.checked;
    const numDecimales = parseInt(document.form1.DECIMAL.options[document.form1.DECIMAL.selectedIndex].value, 10);

    // --- 2. Variables de Cálculo y Acumuladores ---
    let interesTotalAcumulado = 0;
    let capitalTotalAmortizado = 0;
    let cuotasTotalAcumulado = 0;
    
    let tasaInteresPeriodica = 0;
    let valorCuotaFija = 0;          // AN
    let interesPeriodico = 0;        // IN
    let amortizacionPeriodica = 0;  // A1
    let capitalPendienteActual = montoCapital; // CP2
    let capitalBaseAmortizacion = montoCapital; // CP1
    const periodosAmortizar = numeroTotalPagos - periodosGracia;
    
    let textoFrecuenciaPago = "";
    if (pagosPorAnio == 1) textoFrecuenciaPago = "Anual";
    if (pagosPorAnio == 2) textoFrecuenciaPago = "Semestral";
    if (pagosPorAnio == 4) textoFrecuenciaPago = "Trimestral";
    if (pagosPorAnio == 12) textoFrecuenciaPago = "Mensual";

    // Obtener fecha inicial para la tabla
    const startDateInput = document.getElementById("fechaActual").value;
    const fechaInicial = new Date(startDateInput);
    const diaInicial = fechaInicial.getDate();
    const mesInicial = fechaInicial.getMonth() + 1;
    const anioInicial = fechaInicial.getFullYear();
    const fechaDesembolso = `${diaInicial < 10 ? '0' + diaInicial : diaInicial}/${mesInicial < 10 ? '0' + mesInicial : mesInicial}/${anioInicial}`;

    let outputHtml = '';

    // Función auxiliar para calcular la fecha del pago
    function obtenerFechaPago(initialDate, periods) {
        const date = new Date(initialDate);
        date.setMonth(date.getMonth() + periods * (12 / pagosPorAnio)); 
        const d = date.getDate();
        const m = date.getMonth() + 1;
        const y = date.getFullYear();
        return `${d < 10 ? '0' + d : d}/${m < 10 ? '0' + m : m}/${y}`;
    }

    // --- 3. Generación de la Cabecera de Resultados ---
    outputHtml += `
        <div class="results-summary">
            <h2>Tabla de Amortización</h2>
            <div class="results-info-grid">
                <div><label>Sistema:</label> <b>${esFrances ? 'Francés (Cuota Fija)' : 'Alemán (Capital Constante)'}</b></div>
                <div><label>Monto Solicitado:</label> <b>${montoCapital.toFixed(numDecimales)}</b></div>
                <div><label>Tasa de Interés (TAE):</label> <b>${(tasaEfectivaAnual * 100).toFixed(2)}%</b></div>
                <div><label>Frecuencia de Pago:</label> <b>${textoFrecuenciaPago}</b></div>
                <div><label>Plazo Total (Cuotas):</label> <b>${numeroTotalPagos}</b></div>
                ${esFrances ? 
                   `<div><label>Periodo de Gracia:</label> <b>${periodosGracia}</b></div>
                    <div><label>Duración Aprox.:</label> <b>${(numeroTotalPagos / pagosPorAnio).toFixed(1)} años</b></div>` : 
                   `<div><label>Razón Geométrica:</label> <b>${(document.form1.RAZON.value)}%</b></div>
                    <div><label>Duración Aprox.:</label> <b>${(numeroTotalPagos / pagosPorAnio).toFixed(1)} años</b></div>`
                }
            </div>
        </div>
    `;

    // --- 4. Lógica del Sistema Francés ---
    if (esFrances) {
        // Cálculo de la tasa periódica efectiva
        tasaInteresPeriodica = Math.pow(1 + tasaEfectivaAnual, 1 / pagosPorAnio) - 1;
        
        if (esDetallado) {
            outputHtml += `
                <div class="table-wrapper">
                <table class="amortization-table">
                    <thead>
                        <tr>
                            <th>Pago</th>
                            <th>Fecha</th>
                            <th>Interés</th>
                            <th>Capital</th>
                            <th>Cuota</th>
                            <th>Saldo</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
        }

        for (var k = 0; k <= numeroTotalPagos; k++) {
            
            let capitalPendienteInicio = capitalPendienteActual; // Guardamos para el cálculo de interés

            if (k == 0) {
                valorCuotaFija = 0; 
                interesPeriodico = 0; 
                amortizacionPeriodica = 0; 
                capitalPendienteActual = montoCapital;
            } else if (k <= periodosGracia) {
                // Periodo de Gracia
                if (pagaInteresGracia) {
                    valorCuotaFija = montoCapital * tasaInteresPeriodica;
                    interesPeriodico = montoCapital * tasaInteresPeriodica;
                    amortizacionPeriodica = 0;
                    capitalPendienteActual = montoCapital;
                } else {
                    valorCuotaFija = 0;
                    interesPeriodico = 0;
                    // El saldo final se recalcula más tarde si no hay pago de intereses
                    // Si no se pagan intereses, se acumulan al capital (capitalización)
                    capitalPendienteActual = montoCapital * Math.pow(1 + tasaInteresPeriodica, k);
                }
            } else if (k == periodosGracia + 1) { 
                // Primer pago de amortización
                if (periodosGracia > 0 && !pagaInteresGracia) {
                    // Si hubo capitalización, la base de amortización es mayor
                    capitalBaseAmortizacion = montoCapital * Math.pow(1 + tasaInteresPeriodica, periodosGracia);
                } else {
                    capitalBaseAmortizacion = montoCapital;
                }
                
                // Cálculo de la Cuota Fija (basado en el nuevo capitalBaseAmortizacion)
                valorCuotaFija = (capitalBaseAmortizacion * tasaInteresPeriodica) / (1 - Math.pow(1 + tasaInteresPeriodica, -periodosAmortizar));
                
                interesPeriodico = capitalBaseAmortizacion * tasaInteresPeriodica;
                amortizacionPeriodica = valorCuotaFija - interesPeriodico;
                capitalPendienteActual = capitalBaseAmortizacion - amortizacionPeriodica;
                capitalBaseAmortizacion = capitalPendienteActual; // Actualizar para el siguiente ciclo

            } else if (k > periodosGracia + 1) { 
                // Pagos normales después de la gracia
                interesPeriodico = capitalBaseAmortizacion * tasaInteresPeriodica;
                amortizacionPeriodica = valorCuotaFija - interesPeriodico;
                capitalPendienteActual = capitalBaseAmortizacion - amortizacionPeriodica;
                capitalBaseAmortizacion = capitalPendienteActual;
            }
            
            // Acumulación de totales (solo a partir del pago 1)
            if (k > 0) {
                interesTotalAcumulado += interesPeriodico;
                capitalTotalAmortizado += amortizacionPeriodica;
                cuotasTotalAcumulado += valorCuotaFija;
            }
            
            // Generación de la Fila Detallada
            if (esDetallado) {
                outputHtml += `
                    <tr>
                        <td class="table-cell table-center">${k}</td>
                        <td class="table-cell table-center">${k === 0 ? fechaDesembolso : obtenerFechaPago(startDateInput, k)}</td>
                        <td class="table-cell">${redondearDecimales(interesPeriodico, numDecimales)}</td>
                        <td class="table-cell">${redondearDecimales(amortizacionPeriodica, numDecimales)}</td>
                        <td class="table-cell">${redondearDecimales(valorCuotaFija, numDecimales)}</td>
                        <td class="table-cell">${redondearDecimales(capitalPendienteActual, numDecimales)}</td>
                    </tr>
                `;
            }
        }

        if (esDetallado) {
            outputHtml += `
                <tr class="table-totals">
                    <td class="table-cell table-center">Totales:</td>
                    <td class="table-cell"></td>
                    <td class="table-cell">${redondearDecimales(interesTotalAcumulado, numDecimales)}</td>
                    <td class="table-cell">${redondearDecimales(capitalTotalAmortizado, numDecimales)}</td>
                    <td class="table-cell">${redondearDecimales(cuotasTotalAcumulado, numDecimales)}</td>
                    <td class="table-cell">${redondearDecimales(capitalPendienteActual, numDecimales)}</td>
                </tr>
                </tbody></table></div>
            `;
        }
    }

    // --- 5. Lógica del Sistema Alemán ---
    if (esAleman) {
        // Cálculo de la tasa periódica efectiva
        tasaInteresPeriodica = Math.pow(1 + tasaEfectivaAnual, 1 / pagosPorAnio) - 1;
        const amortizacionFija = montoCapital / numeroTotalPagos;
        
        // Resetear acumuladores para el cálculo Alemán si se selecciona
        interesTotalAcumulado = 0;
        capitalTotalAmortizado = 0;
        cuotasTotalAcumulado = 0;
        
        if (esDetallado) {
            outputHtml += `
                <div class="table-wrapper">
                <table class="amortization-table">
                    <thead>
                        <tr>
                            <th>Pago</th>
                            <th>Fecha</th>
                            <th>Interés</th>
                            <th>Capital</th>
                            <th>Cuota</th>
                            <th>Saldo</th>
                        </tr>
                    </thead>
                    <tbody>
            `;
        }

        for (var k = 0; k <= numeroTotalPagos; k++) {
            if (k == 0) {
                valorCuotaFija = 0; 
                interesPeriodico = 0; 
                amortizacionPeriodica = 0; 
                capitalPendienteActual = montoCapital;
            } else {
                // El saldo inicial es el capital menos lo amortizado hasta el pago (k-1)
                let saldoCapitalInicial = montoCapital - (k - 1) * amortizacionFija;
                
                interesPeriodico = saldoCapitalInicial * tasaInteresPeriodica;
                amortizacionPeriodica = amortizacionFija;
                valorCuotaFija = interesPeriodico + amortizacionPeriodica;
                
                capitalPendienteActual = montoCapital - k * amortizacionFija;
                if (capitalPendienteActual < 0.001 && k === numeroTotalPagos) capitalPendienteActual = 0; // Ajuste para el último pago
            }
            
            // Acumulación de totales (solo a partir del pago 1)
            interesTotalAcumulado += interesPeriodico;
            capitalTotalAmortizado += amortizacionPeriodica;
            cuotasTotalAcumulado += valorCuotaFija;

            if (esDetallado) {
                outputHtml += `
                    <tr>
                        <td class="table-cell table-center">${k}</td>
                        <td class="table-cell table-center">${k === 0 ? fechaDesembolso : obtenerFechaPago(startDateInput, k)}</td>
                        <td class="table-cell">${redondearDecimales(interesPeriodico, numDecimales)}</td>
                        <td class="table-cell">${redondearDecimales(amortizacionPeriodica, numDecimales)}</td>
                        <td class="table-cell">${redondearDecimales(valorCuotaFija, numDecimales)}</td>
                        <td class="table-cell">${redondearDecimales(capitalPendienteActual, numDecimales)}</td>
                    </tr>
                `;
            }
        }

        if (esDetallado) {
            outputHtml += `
                <tr class="table-totals">
                    <td class="table-cell table-center">Totales:</td>
                    <td class="table-cell"></td>
                    <td class="table-cell">${redondearDecimales(interesTotalAcumulado, numDecimales)}</td>
                    <td class="table-cell">${redondearDecimales(capitalTotalAmortizado, numDecimales)}</td>
                    <td class="table-cell">${redondearDecimales(cuotasTotalAcumulado, numDecimales)}</td>
                    <td class="table-cell">${redondearDecimales(capitalPendienteActual, numDecimales)}</td>
                </tr>
                </tbody></table></div>
            `;
        }
    }

    // --- 6. Salida Resumida y Botones de Retorno ---

    if (!esDetallado) {
        outputHtml += `
            <div class="table-wrapper" style="max-width: 600px; margin: 20px auto;">
            <table class="amortization-table">
                <thead>
                    <tr>
                        <th>Total Cuota</th>
                        <th>Interés Total</th>
                        <th>Capital Total</th>
                    </tr>
                </thead>
                <tbody>
                    <tr class="table-totals">
                        <td class="table-cell table-center">${redondearDecimales(cuotasTotalAcumulado, numDecimales)}</td>
                        <td class="table-cell table-center">${redondearDecimales(interesTotalAcumulado, numDecimales)}</td>
                        <td class="table-cell table-center">${redondearDecimales(capitalTotalAmortizado, numDecimales)}</td>
                    </tr>
                </tbody>
            </table>
            </div>
        `;
    }
    
    // Botones de navegación
    outputHtml += `
        <div class="nav-links">
            <button type="button" onclick="window.location.reload();" class="btn-return">Volver</button>
            <button type="button" onclick="window.close()" class="btn-close">Cerrar Ventana</button>
        </div>
    `;
    
    // Mostrar los resultados y ocultar el formulario
    resultsDiv.innerHTML = outputHtml;
    formDiv.style.display = 'none';
}
