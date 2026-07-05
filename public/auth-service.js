/**
 * auth-service.js
 * Съдържа помощни функции за Firebase Authentication.
 */

const AuthService = {
    /**
     * Връща преведено съобщение за грешка според кода от Firebase.
     * @param {string} code - Firebase error code
     * @returns {string} - Превод на български
     */
    getBulgarianError: function(code) {
        switch (code) {
            case 'auth/invalid-email':
                return 'Невалиден имейл адрес.';
            case 'auth/user-disabled':
                return 'Този профил е деактивиран.';
            case 'auth/user-not-found':
            case 'auth/wrong-password':
                return 'Грешен имейл или парола.';
            case 'auth/email-already-in-use':
                return 'Вече има регистрация с този имейл.';
            case 'auth/weak-password':
                return 'Паролата трябва да е поне 6 символа.';
            case 'auth/operation-not-allowed':
                return 'Входът с Google не е активиран. Моля, свържете се с администратор.';
            case 'auth/popup-blocked':
                return 'Изскачащият прозорец беше блокиран от браузъра.';
            case 'auth/unauthorized-domain':
                return 'Този домейн не е оторизиран за вход с Google.';
            case 'auth/operation-not-supported-in-this-environment':
                return 'Тази операция не се поддържа в текущата среда (напр. локален файл).';
            default:
                return 'Възникна грешка при автентикацията.';
        }
    }
};

if (typeof window !== 'undefined') {
    window.AuthService = AuthService;
}
