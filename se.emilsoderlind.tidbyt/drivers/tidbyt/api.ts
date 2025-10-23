/* eslint-disable @typescript-eslint/no-explicit-any */
// eslint-disable-next-line
import { ConfigType } from "./device";

const API_URL = `https://api.tidbyt.com/v0`;

type TidbytDevice = {
  id: string;
  displayName: string;
  brightness: number;
  lastSeen: string;
  autoDim: boolean;
};

const validateTidbytDevice = (device: unknown): device is TidbytDevice => {
  const d = device as { [key: string]: unknown };
  return (
    typeof d === "object" &&
    d !== null &&
    typeof d.id === "string" &&
    typeof d.displayName === "string" &&
    typeof d.brightness === "number" &&
    typeof d.lastSeen === "string" &&
    typeof d.autoDim === "boolean"
  );
};

export const initialTidbytCall = async () => {
  const response = await fetch(`${API_URL}/apps`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(
      `HTTP error! Status: ${response.status} - ${await response.text()}`
    );
  }

  const jsonResponse = await response.json();

  return jsonResponse;
};

export const fetchDevice = async (deviceId: string, apiToken: string) => {
  const response = await fetch(`${API_URL}/devices/${deviceId}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${apiToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(
      `HTTP error! Status: ${response.status} - ${await response.text()}`
    );
  }

  const jsonResponse = await response.json();

  if (!validateTidbytDevice(jsonResponse)) {
    throw Error("Retrieved something unexpected");
  }

  const device = jsonResponse;

  return device;
};

type InstallResponse = {
  id: string;
  appID: string;
};

const validateinstallResponse = (resp: unknown): resp is InstallResponse => {
  const d = resp as { [key: string]: unknown };
  return (
    typeof d === "object" &&
    d !== null &&
    typeof d.id === "string" &&
    typeof d.appID === "string"
  );
};

const removeNullValues = (
  config: Record<string, any>
): { [key: string]: string } => {
  return Object.keys(config).reduce<{ [key: string]: string }>((acc, key) => {
    if (config[key] !== null) {
      acc[key] = String(config[key]) as string;
    }
    return acc;
  }, {});
};

export const installMessagesTidbytApp = async (
  deviceId: string,
  apiToken: string,
  config: ConfigType
) => {
  const payload = {
    appID: "messages",
    config: removeNullValues(config),
  };

  const response = await fetch(`${API_URL}/devices/${deviceId}/install`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(
      `HTTP error! Status: ${response.status} - ${await response.text()}`
    );
  }

  const jsonResponse = await response.json();

  if (!validateinstallResponse(jsonResponse)) {
    throw Error("Retrieved something unexpected");
  }

  return jsonResponse;
};

export const updateInstallation = async (
  deviceId: string,
  apiToken: string,
  installationId: string,
  config: Record<string, any>
) => {
  await initialTidbytCall();

  const payload = {
    config: removeNullValues(config),
  };

  const response = await fetch(
    `${API_URL}/devices/${deviceId}/installations/${installationId}`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    throw new Error(
      `HTTP error! Status: ${response.status} - ${await response.text()}`
    );
  }

  const jsonResponse = await response.json();

  return jsonResponse;
};

export const updateDeviceDetails = async (
  deviceId: string,
  apiToken: string,
  payload: Record<string, any>
) => {
  const response = await fetch(`${API_URL}/devices/${deviceId}`, {
    method: "PATCH",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(removeNullValues(payload)),
  });

  if (!response.ok) {
    throw new Error(
      `HTTP error! Status: ${response.status} - ${await response.text()}`
    );
  }

  const jsonResponse = await response.json();

  return jsonResponse;
};

export const deleteInstallation = async (
  deviceId: string,
  apiToken: string,
  installationId: string
) => {
  const response = await fetch(
    `${API_URL}/devices/${deviceId}/installations/${installationId}`,
    {
      method: "DELETE",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      `HTTP error! Status: ${response.status} - ${await response.text()}`
    );
  }

  const jsonResponse = await response.json();

  return jsonResponse;
};
