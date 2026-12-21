import { Resend } from "resend";
import { env } from "./env.js";

export const mailer =
    env.RESEND_API_KEY && env.EMAIL_FROM
        ? { client: new Resend(env.RESEND_API_KEY), from: `Meterline <${env.EMAIL_FROM}>` }
        : null;
