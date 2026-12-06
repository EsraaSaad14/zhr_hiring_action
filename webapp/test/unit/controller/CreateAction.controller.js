/*global QUnit*/

sap.ui.define([
	"zhr/zhrhiringaction/controller/CreateAction.controller"
], function (Controller) {
	"use strict";

	QUnit.module("CreateAction Controller");

	QUnit.test("I should test the CreateAction controller", function (assert) {
		var oAppController = new Controller();
		oAppController.onInit();
		assert.ok(oAppController);
	});

});
