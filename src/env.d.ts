namespace App {
    interface Locals {
        [key: string]: any;
    }
}

interface Window {
    SetLoading: (isLoading: boolean) => void;
    Confirm: (text: string) => Promise<boolean>;
    Alert: (text: string) => void;
    ActionError: (action: Promise<any>) => Promise<string | null>;
}
