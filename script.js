// Dados globais
let userData = {};
let isEditing = false;

// Elementos DOM
const formSection = document.getElementById('form-section');
const resultSection = document.getElementById('result-section');
const registrationForm = document.getElementById('registration-form');
const dataDisplay = document.getElementById('data-display');
const qrCodeDiv = document.getElementById('qr-code');
const editBtn = document.getElementById('edit-btn');
const newRegistrationBtn = document.getElementById('new-registration');

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    loadSavedData();
    setupEventListeners();
    setupInputMasks();
    setupValidation();
    
    // Verificar se há dados salvos e mostrar automaticamente
    if (userData && Object.keys(userData).length > 0) {
        setTimeout(() => {
            showResult();
            addNewRegistrationButton();
        }, 500);
    }
});

// Event Listeners
function setupEventListeners() {
    registrationForm.addEventListener('submit', handleFormSubmit);
    editBtn.addEventListener('click', handleEdit);
    newRegistrationBtn.addEventListener('click', handleNewRegistration);
    
    // Auto-save durante digitação
    const inputs = registrationForm.querySelectorAll('input, select');
    inputs.forEach(input => {
        input.addEventListener('input', debounce(autoSave, 1000));
    });
}

// Máscaras de input
function setupInputMasks() {
    const cpfInput = document.getElementById('cpf');
    const telefoneInput = document.getElementById('telefone');
    const cepInput = document.getElementById('cep');
    
    cpfInput.addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        value = value.replace(/(\d{3})(\d)/, '$1.$2');
        value = value.replace(/(\d{3})(\d)/, '$1.$2');
        value = value.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
        e.target.value = value;
    });
    
    telefoneInput.addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        value = value.replace(/(\d{2})(\d)/, '($1) $2');
        value = value.replace(/(\d{4,5})(\d{4})$/, '$1-$2');
        e.target.value = value;
    });
    
    cepInput.addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        value = value.replace(/(\d{5})(\d)/, '$1-$2');
        e.target.value = value;
    });
}

// Validação em tempo real
function setupValidation() {
    const inputs = registrationForm.querySelectorAll('input[required], select[required]');
    
    inputs.forEach(input => {
        input.addEventListener('blur', function() {
            validateField(this);
        });
        
        input.addEventListener('input', function() {
            clearFieldError(this);
        });
    });
}

function validateField(field) {
    const formGroup = field.closest('.form-group');
    const value = field.value.trim();
    let isValid = true;
    let errorMessage = '';
    
    // Validação básica de campo obrigatório
    if (!value) {
        isValid = false;
        errorMessage = 'Este campo é obrigatório';
    } else {
        // Validações específicas
        switch (field.type) {
            case 'email':
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(value)) {
                    isValid = false;
                    errorMessage = 'E-mail inválido';
                }
                break;
                
            case 'text':
                if (field.id === 'cpf') {
                    const cpfRegex = /^\d{3}\.\d{3}\.\d{3}-\d{2}$/;
                    if (!cpfRegex.test(value) || !isValidCPF(value)) {
                        isValid = false;
                        errorMessage = 'CPF inválido';
                    }
                } else if (field.id === 'cep') {
                    const cepRegex = /^\d{5}-\d{3}$/;
                    if (!cepRegex.test(value)) {
                        isValid = false;
                        errorMessage = 'CEP inválido';
                    }
                }
                break;
                
            case 'tel':
                const phoneRegex = /^\(\d{2}\) \d{4,5}-\d{4}$/;
                if (!phoneRegex.test(value)) {
                    isValid = false;
                    errorMessage = 'Telefone inválido';
                }
                break;
        }
    }
    
    // Aplicar classes de validação
    formGroup.classList.remove('error', 'success');
    const existingError = formGroup.querySelector('.error-message');
    if (existingError) {
        existingError.remove();
    }
    
    if (!isValid) {
        formGroup.classList.add('error');
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${errorMessage}`;
        formGroup.appendChild(errorDiv);
    } else if (value) {
        formGroup.classList.add('success');
    }
    
    return isValid;
}

function clearFieldError(field) {
    const formGroup = field.closest('.form-group');
    formGroup.classList.remove('error');
    const errorMessage = formGroup.querySelector('.error-message');
    if (errorMessage) {
        errorMessage.remove();
    }
}

// Validação de CPF
function isValidCPF(cpf) {
    cpf = cpf.replace(/[^\d]/g, '');
    
    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) {
        return false;
    }
    
    let sum = 0;
    for (let i = 0; i < 9; i++) {
        sum += parseInt(cpf.charAt(i)) * (10 - i);
    }
    let remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf.charAt(9))) return false;
    
    sum = 0;
    for (let i = 0; i < 10; i++) {
        sum += parseInt(cpf.charAt(i)) * (11 - i);
    }
    remainder = (sum * 10) % 11;
    if (remainder === 10 || remainder === 11) remainder = 0;
    if (remainder !== parseInt(cpf.charAt(10))) return false;
    
    return true;
}

// Manipulação do formulário
function handleFormSubmit(e) {
    e.preventDefault();
    
    // Validar todos os campos
    const inputs = registrationForm.querySelectorAll('input[required], select[required]');
    let isFormValid = true;
    
    inputs.forEach(input => {
        if (!validateField(input)) {
            isFormValid = false;
        }
    });
    
    if (!isFormValid) {
        showNotification('Por favor, corrija os erros no formulário', 'error');
        return;
    }
    
    // Coletar dados do formulário
    const formData = new FormData(registrationForm);
    userData = {};
    
    for (let [key, value] of formData.entries()) {
        userData[key] = value;
    }
    
    // Adicionar timestamp
    userData.timestamp = new Date().toLocaleString('pt-BR');
    userData.id = Date.now().toString();
    
    // Salvar dados
    saveData();
    
    // Mostrar resultado
    showResult();
    
    showNotification('Cadastro realizado com sucesso!', 'success');
}

// Exibir resultado
function showResult() {
    // Animação de saída do formulário
    formSection.style.animation = 'slideOutLeft 0.5s ease-in forwards';
    
    setTimeout(() => {
        formSection.classList.remove('active');
        resultSection.classList.add('active');
        resultSection.style.animation = 'slideInRight 0.6s ease-out forwards';
        
        // Exibir dados com delay
        setTimeout(() => {
            displayUserData();
        }, 200);
        
        // Gerar QR Code com delay
        setTimeout(() => {
            generateQRCode();
        }, 800);
    }, 500);
}

// Exibir dados do usuário
function displayUserData() {
    const fields = {
        nome: { label: 'Nome Completo', icon: 'fas fa-user' },
        email: { label: 'E-mail', icon: 'fas fa-envelope' },
        telefone: { label: 'Telefone', icon: 'fas fa-phone' },
        cpf: { label: 'CPF', icon: 'fas fa-id-card' },
        endereco: { label: 'Endereço', icon: 'fas fa-map-marker-alt' },
        cidade: { label: 'Cidade', icon: 'fas fa-city' },
        estado: { label: 'Estado', icon: 'fas fa-map' },
        cep: { label: 'CEP', icon: 'fas fa-mail-bulk' },
        timestamp: { label: 'Data do Cadastro', icon: 'fas fa-calendar' }
    };
    
    let html = '';
    
    for (let [key, value] of Object.entries(userData)) {
        if (key !== 'id' && fields[key]) {
            html += `
                <div class="data-item">
                    <span class="data-label">
                        <i class="${fields[key].icon}"></i>
                        ${fields[key].label}:
                    </span>
                    <span class="data-value">${value}</span>
                </div>
            `;
        }
    }
    
    dataDisplay.innerHTML = html;
}

// Gerar QR Code
function generateQRCode() {
    // Função modificada para manter a imagem estática do QR code
    // A imagem do QR code já está definida no HTML
    console.log('QR Code estático sendo usado');
}

// Editar dados
function handleEdit() {
    isEditing = true;
    
    // Preencher formulário com dados existentes
    for (let [key, value] of Object.entries(userData)) {
        const input = document.getElementById(key);
        if (input) {
            input.value = value;
        }
    }
    
    // Voltar para o formulário
    resultSection.classList.remove('active');
    formSection.classList.add('active');
    
    // Focar no primeiro campo
    document.getElementById('nome').focus();
    
    showNotification('Modo de edição ativado', 'info');
}

// Novo cadastro
function handleNewRegistration() {
    isEditing = false;
    userData = {};
    
    // Animação de saída do resultado
    resultSection.style.animation = 'slideOutRight 0.5s ease-in forwards';
    
    // Remover botão de novo cadastro com animação
    const newRegBtn = document.querySelector('.btn-new-registration');
    if (newRegBtn) {
        newRegBtn.style.animation = 'slideOutUp 0.3s ease-in forwards';
        setTimeout(() => {
            newRegBtn.remove();
        }, 300);
    }
    
    setTimeout(() => {
        // Limpar dados salvos
        localStorage.removeItem('userData');
        
        // Limpar formulário
         form.reset();
         
         // Limpar validações
         const formGroups = form.querySelectorAll('.form-group');
        formGroups.forEach(group => {
            group.classList.remove('error', 'success');
            const errorMessage = group.querySelector('.error-message');
            if (errorMessage) {
                errorMessage.remove();
            }
        });
        
        // Mostrar formulário com animação
        resultSection.classList.remove('active');
        formSection.classList.add('active');
        formSection.style.animation = 'slideInLeft 0.6s ease-out forwards';
        
        // Não limpar o QR code estático
        // qrCodeDiv.innerHTML = '';
        
        // Focar no primeiro campo com delay
         setTimeout(() => {
             document.getElementById('name').focus();
         }, 600);
    }, 500);
    
    showNotification('Novo cadastro iniciado', 'info');
}

// Salvar dados no localStorage
function saveData() {
    try {
        localStorage.setItem('userData', JSON.stringify(userData));
    } catch (error) {
        console.error('Erro ao salvar dados:', error);
        showNotification('Erro ao salvar dados', 'error');
    }
}

// Carregar dados salvos
function loadSavedData() {
    try {
        const savedData = localStorage.getItem('userData');
        if (savedData) {
            userData = JSON.parse(savedData);
            
            // Se há dados salvos, mostrar opção de continuar
            if (Object.keys(userData).length > 0) {
                showContinueOption();
            }
        }
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
    }
}

// Adicionar botão de novo cadastro no topo
function addNewRegistrationButton() {
    // Remover botão existente se houver
    const existingBtn = document.querySelector('.top-new-registration');
    if (existingBtn) {
        existingBtn.remove();
    }
    
    const newBtn = document.createElement('button');
    newBtn.className = 'top-new-registration btn-new-registration';
    newBtn.innerHTML = '<i class="fas fa-plus-circle"></i> Novo Cadastro';
    newBtn.onclick = function() {
        handleNewRegistration();
        this.remove();
    };
    
    // Adicionar no topo da página, após o header
    const header = document.querySelector('.header');
    header.insertAdjacentElement('afterend', newBtn);
    
    // Animação de entrada
    setTimeout(() => {
        newBtn.classList.add('show');
    }, 100);
}

// Mostrar opção de continuar
function showContinueOption() {
    const continueBtn = document.createElement('button');
    continueBtn.className = 'btn-secondary';
    continueBtn.style.marginBottom = '20px';
    continueBtn.innerHTML = '<i class="fas fa-history"></i> Continuar cadastro anterior';
    continueBtn.onclick = function() {
        showResult();
        this.remove();
    };
    
    const form = document.querySelector('.form');
    form.insertBefore(continueBtn, form.firstChild);
}

// Auto-save
function autoSave() {
    if (isEditing || Object.keys(userData).length > 0) {
        const formData = new FormData(registrationForm);
        const tempData = {};
        
        for (let [key, value] of formData.entries()) {
            if (value.trim()) {
                tempData[key] = value;
            }
        }
        
        if (Object.keys(tempData).length > 0) {
            localStorage.setItem('tempUserData', JSON.stringify(tempData));
        }
    }
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Notificações
function showNotification(message, type = 'info') {
    // Remover notificação existente
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${getNotificationIcon(type)}"></i>
        <span>${message}</span>
    `;
    
    // Estilos da notificação
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${getNotificationColor(type)};
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 1000;
        display: flex;
        align-items: center;
        gap: 10px;
        font-weight: 500;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Remover após 3 segundos
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 300);
    }, 3000);
}

function getNotificationIcon(type) {
    const icons = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    return icons[type] || 'info-circle';
}

function getNotificationColor(type) {
    const colors = {
        success: '#4CAF50',
        error: '#f44336',
        warning: '#ff9800',
        info: '#2196F3'
    };
    return colors[type] || '#2196F3';
}

// Adicionar animações CSS para notificações
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Prevenir perda de dados
window.addEventListener('beforeunload', function(e) {
    const formData = new FormData(registrationForm);
    let hasData = false;
    
    for (let [key, value] of formData.entries()) {
        if (value.trim()) {
            hasData = true;
            break;
        }
    }
    
    if (hasData && !Object.keys(userData).length) {
        e.preventDefault();
        e.returnValue = 'Você tem dados não salvos. Tem certeza que deseja sair?';
    }
});