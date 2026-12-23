const sender=require("../config/sender");
const base={NODE_ENV:"production",RESEND_API_KEY:"fake"};
test("accept valid sender format",()=>expect(sender({...base,EMAIL_FROM:"GymFlow <hello@notify.example.org>"})).toBe("GymFlow <hello@notify.example.org>"));
test.each(["","EMAIL_FROM=\"GymFlow <hello@notify.example.org>\"","GymFlow <onboarding@resend.dev>","a@host.test\nBcc: b@host.test"])("reject invalid production sender %s",EMAIL_FROM=>{
  expect(()=>sender({...base,EMAIL_FROM})).toThrow();
});
test("development may use the testing domain",()=>expect(sender({...base,NODE_ENV:"development",EMAIL_FROM:"onboarding@resend.dev"})).toBe("onboarding@resend.dev"));
