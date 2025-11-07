document.addEventListener('DOMContentLoaded', () => {
    // === Seletor de elementos e variáveis de controle ===
    const steps = document.querySelectorAll('.step');
    const nextButtons = document.querySelectorAll('.next-btn');
    const progressBar = document.querySelector('.progress-bar');
    const submitBtn = document.getElementById('submit-form-btn');
    const totalSteps = steps.length;
    let currentStep = 0;

    // --- Variáveis para armazenar os dados do formulário e o webhook ---
    const formData = {};
    const webhookUrl = 'https://n8n.minhaultimatentativa.com/webhook/consegsys'; // ALTERAR PARA O WEBHOOK DO NOVO CLIENTE

    // ====================================================================
    // >>> LÓGICA PARA CAPTURAR E SALVAR OS UTMS DA URL NO LOCALSTORAGE <<<
    // ====================================================================
    
    // Pega os parâmetros da URL. Ex: ?utm_source=google
    const urlParams = new URLSearchParams(window.location.search);

    // Salva cada parâmetro UTM no localStorage se ele existir na URL
    if (urlParams.has('utm_source')) {
        localStorage.setItem('utm_source', urlParams.get('utm_source'));
    }
    if (urlParams.has('utm_campaign')) {
        localStorage.setItem('utm_campaign', urlParams.get('utm_campaign'));
    }
    if (urlParams.has('utm_term')) {
        localStorage.setItem('utm_term', urlParams.get('utm_term'));
    }
    if (urlParams.has('utm_content')) {
        localStorage.setItem('utm_content', urlParams.get('utm_content'));
    }
    // ====================================================================

    // === FUNÇÕES AUXILIARES DO FORMULÁRIO ===
    
    // Função de máscara para o campo de WhatsApp
    function applyWhatsappMask(value) {
        value = value.replace(/\D/g, ''); // Remove todos os caracteres não numéricos
        value = value.substring(0, 11); // Limita a 11 dígitos (DDD + 9 + 8 dígitos)

        // Adiciona os parênteses do DDD
        if (value.length > 2) {
            value = `(${value.substring(0, 2)}) ${value.substring(2)}`;
        }
        // Adiciona o hífen do número
        if (value.length > 10) {
            value = `${value.substring(0, 10)}-${value.substring(10, 14)}`;
        } else if (value.length > 9) {
            value = `${value.substring(0, 9)}-${value.substring(9, 13)}`;
        }
        
        return value;
    }

    // Atualiza a barra de progresso
    function updateProgressBar() {
        const progressPercentage = (currentStep / (totalSteps - 1)) * 100;
        progressBar.style.width = `${progressPercentage}%`;
    }

    // Exibe o passo atual do formulário
    function showStep(stepIndex) {
        steps.forEach((step, index) => {
            step.classList.remove('active-step');
            if (index === stepIndex) {
                step.classList.add('active-step');
            }
        });
        updateProgressBar();
    }
    
    // Coleta os dados de todos os campos do formulário E OS UTMS
    function collectFormData() {
        // Coleta os campos de texto
        formData.nome = document.getElementById('nome')?.value || '';
        formData.empresa = document.getElementById('empresa')?.value || '';
        formData.whatsapp = document.getElementById('whatsapp')?.value || '';

        // Coleta os campos de rádio
        formData.crm_bi = document.querySelector('input[name="crm_bi"]:checked')?.value || '';
        formData.pessoas = document.querySelector('input[name="pessoas"]:checked')?.value || '';
        formData.segmento = document.querySelector('input[name="segmento"]:checked')?.value || '';
        formData.cargo = document.querySelector('input[name="cargo"]:checked')?.value || '';

        // Adiciona os parâmetros UTM do localStorage ao formData
        formData.utm_source = localStorage.getItem('utm_source') || '';
        formData.utm_campaign = localStorage.getItem('utm_campaign') || '';
        formData.utm_term = localStorage.getItem('utm_term') || '';
        formData.utm_content = localStorage.getItem('utm_content') || '';
    }

    // ====================================================================
    
    // === FUNÇÃO PARA ENVIAR OS DADOS (NOVA VERSÃO) ===
    
    // Envia os dados para o webhook e redireciona para a página de obrigado.
    // Se o lead não preencheu os campos, ele é redirecionado para a página de "curioso".
    async function sendToWebhook() {
        // Coleta os dados dos campos principais
        const nome = document.getElementById('nome')?.value;
        const empresa = document.getElementById('empresa')?.value;
        const whatsapp = document.getElementById('whatsapp')?.value;
        
        // --- Validação do formato do WhatsApp ---
        // Remove todos os caracteres não numéricos para validar
        const whatsappNumeros = whatsapp.replace(/\D/g, '');
        
        // Verifica se o WhatsApp tem 11 dígitos (DDD + 9 dígitos)
        if (whatsappNumeros.length !== 11) {
            alert('Por favor, preencha um número de WhatsApp válido com DDD. Exemplo: (48) 99173-1831');
            return; // Impede o envio
        }
        
        // --- Condição para verificar os campos obrigatórios ---
        // Se algum dos campos (nome, empresa ou whatsapp) estiver vazio,
        // ele é um "curioso". Redireciona para a página de curioso, que NÃO tem o Pixel.
        if (!nome || !empresa || !whatsapp) {
            // Redireciona para a página de "curioso"
            window.location.href = 'lp_obrigadoc'; 
            return; // Interrompe a função aqui, não envia para o webhook
        }

        // Se os dados estiverem preenchidos, continua com a lógica de envio
        collectFormData();
        
        try {
            const response = await fetch(webhookUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData),
            });

            if (response.ok) {
                // Se a requisição foi bem-sucedida, redireciona para a página de obrigado
                // que contém o código do Pixel.
                window.location.href = 'lp_obrigado';
            } else {
                // Se a requisição falhou, trata como um "curioso" e redireciona para a página sem o Pixel.
                console.error('Falha ao enviar os dados. Status:', response.status);
                window.location.href = 'lp_obrigadoc';
            }
        } catch (error) {
            // Se houver um erro de rede ou na requisição, também trata como "curioso".
            console.error('Erro na requisição:', error);
            window.location.href = 'lp_obrigadoc';
        }
    }
    
    // === LISTENERS DE EVENTOS ===

    // Adiciona o evento de clique para o botão de envio
    if (submitBtn) {
        submitBtn.addEventListener('click', sendToWebhook);
    }
    
    // Adiciona a máscara ao campo de WhatsApp
    const whatsappInput = document.getElementById('whatsapp');
    if (whatsappInput) {
        whatsappInput.addEventListener('input', (event) => {
            event.target.value = applyWhatsappMask(event.target.value);
        });
    }
    
    // Lógica para navegação entre etapas
    nextButtons.forEach(button => {
        button.addEventListener('click', () => {
            if (currentStep < steps.length - 1) {
                currentStep++;
                showStep(currentStep);
            }
        });
    });

    // Lógica para habilitar o botão "Próximo" em perguntas de múltipla escolha
    const radioGroups = document.querySelectorAll('.options-group');
    radioGroups.forEach(group => {
        const nextBtn = group.nextElementSibling;
        const radios = group.querySelectorAll('input[type="radio"]');

        radios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (group.querySelector('input[type="radio"]:checked')) {
                    nextBtn.disabled = false;
                }
            });
        });
    });

    // === INICIALIZAÇÃO ===
    updateProgressBar();
    showStep(currentStep);
});