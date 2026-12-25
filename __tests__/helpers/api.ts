import { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios";

import api from "../../src/services/api";

export interface FakeRequest {
  method: string;
  url: string;
  data: unknown;
}

interface FakeResponse {
  status: number;
  data?: unknown;
}

/**
 * Troca a rede do axios por uma API falsa. O restante do cliente (baseURL,
 * serialização do corpo, erro para status fora de 2xx) continua o de verdade.
 * Devolve a lista das requisições feitas.
 */
export function fakeApi(
  respond: (request: FakeRequest) => FakeResponse
): FakeRequest[] {
  const requests: FakeRequest[] = [];

  api.defaults.adapter = async (
    config: InternalAxiosRequestConfig
  ): Promise<AxiosResponse> => {
    const request: FakeRequest = {
      method: String(config.method).toUpperCase(),
      url: api.getUri(config),
      data: config.data ? JSON.parse(config.data) : undefined,
    };

    requests.push(request);

    const { status, data } = respond(request);
    const response: AxiosResponse = {
      status,
      data,
      statusText: "",
      headers: {},
      config,
    };

    if (status >= 200 && status < 300) {
      return response;
    }

    throw new AxiosError(
      `Request failed with status code ${status}`,
      AxiosError.ERR_BAD_REQUEST,
      config,
      null,
      response
    );
  };

  return requests;
}
