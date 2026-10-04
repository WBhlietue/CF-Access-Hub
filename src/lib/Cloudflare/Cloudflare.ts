import Cloudflare from "cloudflare";

export const client = new Cloudflare({
    apiToken: process.env.API_TOKEN,
});
export const API_TOKEN = process.env.API_TOKEN;
export const ACCOUNT_ID = process.env.ACCOUNT_ID;
