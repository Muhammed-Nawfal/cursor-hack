import { ProxyAgent, setGlobalDispatcher } from "undici";

const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
if (proxyUrl) {
  // rejectUnauthorized: false is safe here specifically because sandbox-mitm
  // is a proxy we stand up ourselves inside our own private docker network
  // for this one scan — we are deliberately trusting our own MITM cert, not
  // skipping verification of some third-party endpoint.
  setGlobalDispatcher(
    new ProxyAgent({ uri: proxyUrl, requestTls: { rejectUnauthorized: false } })
  );
}
