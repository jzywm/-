var createError = require('http-errors');
var express = require('express');
const dotenv = require('dotenv');
require('dotenv').config();
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
const cors = require('cors');
const morgan = require('morgan');
const router = require('./routes/index');
const connectDB = require('./config/db');

var indexRouter = require('./routes/index');
const { post } = require('./model/userModel');

var app = express();

connectDB();
// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(cors());
app.use(morgan('dev'));


app.use('/api/v1', router);

// cors处理跨域问题
// const corsOptions = {
//   origin: 'locallstorag' // 只允许这个域名
// *允许所有的网站访问
// Access-Control-Request-Method: POST
// Access-Control-Request-Headers:*
// };
// app.use(cors(corsOptions));

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

// error handler
app.use(function (err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.status(500).json({
    success: false,
    message: err.message
  });
});



module.exports = app;
