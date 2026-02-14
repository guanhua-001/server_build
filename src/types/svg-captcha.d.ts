declare module 'svg-captcha' {
  const svgCaptcha: {
    create: (options?: Record<string, unknown>) => {
      data: string;
      text: string;
    };
  };

  export default svgCaptcha;
}
