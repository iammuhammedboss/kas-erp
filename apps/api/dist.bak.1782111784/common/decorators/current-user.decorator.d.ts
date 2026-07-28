export interface RequestUser {
    id: string;
    email: string;
    role: string;
    customerId: string | null;
}
export declare const CurrentUser: (...dataOrPipes: unknown[]) => ParameterDecorator;
