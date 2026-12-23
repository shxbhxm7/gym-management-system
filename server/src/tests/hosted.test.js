const {hostedDatabase,initialize}=require("../config/hosted");
test("hosted database URL keeps TLS identity checks and decodes credentials",()=>{
  expect(hostedDatabase("mysql://user%40name:p%23w@db.example.test:4000/test?ssl=false")).toMatchObject({
    host:"db.example.test",database:"test",port:4000,user:"user@name",password:"p#w",ssl:{verifyIdentity:true,rejectUnauthorized:true}
  });
  expect(()=>hostedDatabase("mysql://a:b@db/")).toThrow();
});
test("startup uses only additive table creation and schema checks",async()=>{
  const query=jest.fn();
  await initialize({query});
  const statements=query.mock.calls.map(c=>c[0]);
  expect(statements.length).toBeGreaterThan(15);
  expect(statements.every(s=>/^(CREATE TABLE IF NOT EXISTS |SELECT )/.test(s))).toBe(true);
});
