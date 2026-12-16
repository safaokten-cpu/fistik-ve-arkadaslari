import { Config } from "@remotion/cli/config";

Config.setChromiumOpenGlRenderer("swangle");
Config.setChromiumMultiProcessOnLinux(false);
Config.setDelayRenderTimeoutInMilliseconds(180000);
