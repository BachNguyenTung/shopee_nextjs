import React, {useTransition} from "react";
import {useFormik} from "formik";
import * as Yup from "yup";
import {Checkbox, Stack, TextField} from "@mui/material";
import PropTypes from "prop-types";
import Link from "next/link";
import {useUserContext} from "@/context/UserProvider";
import withContainer from "@/components/withContainer";
import {useRouter} from "next/navigation";
import {Button} from "@shoppe_nextjs/ui";

function LoginContainer({ isRegisterPage, isLoginPage, submitText }) {
  const { signIn, register } = useUserContext();
  const router = useRouter()
  const [isPending, startTranstion] = useTransition()
  const [check, setCheck] = React.useState(false)
  const onSubmit = async (values) => {
    if (isRegisterPage) {
      await handleReg(values)
      return
    }
    await handleLogin(values)
  };

  const handleReg = async (values) => {
    try {
      startTranstion(async () => {
        const userCredential = await register(values);
        if (userCredential) {
          const user = userCredential.user;
          const randomName = Math.random().toString(36).substring(2);

          await user.updateProfile({
            displayName: randomName,
          });
        }
      })
    } catch (error) {
      const errorCode = error.code;
      const errorMessage = error.message;
      if (errorCode === "auth/weak-password") {
        alert("Mật khẩu quá ngắn.");
      } else {
        alert(errorMessage);
      }
    } finally {
      router.push("/");
    }
  }

  const handleLogin = async (values) => {
    try {
      startTranstion(async () => {
        await signIn({ ...values, remember: check });
        // Only leave once the session cookie exists, or /account would send the user back here
        router.push("/");
      })
    } catch (error) {
      var errorCode = error.code;
      var errorMessage = error.message;
      if (errorCode === "auth/wrong-password") {
        alert("Mật khẩu không đúng!.");
      } else {
        alert(errorMessage);
      }
    }
  }

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
      confirmPassword: "",
    },
    validationSchema: Yup.object({
      email: Yup.string()
        .email("Email không đúng định dạng")
        .required("Vui lòng nhập email"),
      password: Yup.string()
        .min(6, "Mật khẩu phải chứa ít nhất 6 ký tự")
        .required("Vui lòng nhập mật khẩu"),
      confirmPassword:
        isRegisterPage &&
        Yup.string()
          .oneOf([Yup.ref("password"), null], "Mật khẩu phải trùng nhau")
          .required("Vui lòng nhập lại mật khẩu"),
    }),
    onSubmit: onSubmit,
  });
  return (
    <div className="main main--login">
      <form
        className="login-content"
        // onSubmit={isLoginPage ? handleLogin : handleRegister}
        onSubmit={formik.handleSubmit}
      >
        <span className="login-content__title"> {submitText}</span>
        <Stack mt="2rem" spacing="1rem">
          <TextField
            id="email"
            type="text"
            {...formik.getFieldProps("email")}
            label="Email"
            size="small"
            error={formik.touched.email && Boolean(formik.errors.email)}
            helperText={formik.touched.email && formik.errors.email}
            InputProps={{ style: { fontSize: "1.3rem" } }}
            InputLabelProps={{ style: { fontSize: "1.3rem" } }}
            FormHelperTextProps={{ style: { fontSize: "1.3rem" } }}
          />

          <TextField
            id="password"
            type="password"
            {...formik.getFieldProps("password")}
            label="Mật khẩu"
            size="small"
            error={
              formik.touched.password && Boolean(formik.errors.password)
            }
            helperText={formik.touched.password && formik.errors.password}
            InputProps={{ style: { fontSize: "1.3rem" } }}
            InputLabelProps={{ style: { fontSize: "1.3rem" } }}
            FormHelperTextProps={{ style: { fontSize: "1.3rem" } }}
          />
          {isRegisterPage && (
            <TextField
              id="confirmPassword"
              type="password"
              {...formik.getFieldProps("confirmPassword")}
              label="Nhập lại mật khẩu"
              size="small"
              error={
                formik.touched.confirmPassword &&
                Boolean(formik.errors.confirmPassword)
              }
              helperText={
                formik.touched.confirmPassword &&
                formik.errors.confirmPassword
              }
              InputProps={{ style: { fontSize: "1.3rem" } }}
              InputLabelProps={{ style: { fontSize: "1.3rem" } }}
              FormHelperTextProps={{ style: { fontSize: "1.3rem" } }}
            />
          )}
        </Stack>
        {isLoginPage && (
          <div className={'flex items-center gap-2 mt-2'}>
            <Checkbox checked={check} onChange={(e) => setCheck(e.target.checked)} />
            <span className={'text-14 '}>Ghi nhớ đăng nhập</span>
          </div>
        )}
        <Button
          isLoading={isPending}
          type="submit"
          className="btn login-content__submit"
        >
          {submitText}
        </Button>
        {isRegisterPage && (
          <span className="login-content__rule">
                Bằng việc đăng kí, bạn đã đồng ý với Shopee về Điều khoản dịch
                vụ và Chính sách bảo mật
              </span>
        )}
        <span className="login-content__register-wrapper">
              {isLoginPage && (
                <>
                  Bạn mới biết đến Shopee?
                  <Link href="/register" className="login-content__register">
                    Đăng ký
                  </Link>
                </>
              )}
          {isRegisterPage && (
            <>
              Bạn đã có tài khoản?
              <Link href="/login" className="login-content__register">
                Đăng nhập
              </Link>
            </>
          )}
            </span>
      </form>
    </div>
  );
}

LoginContainer.propTypes = {
  isLoginPage: PropTypes.bool,
  isRegisterPage: PropTypes.bool,
  submitText: PropTypes.string,
};

export default withContainer(LoginContainer);
